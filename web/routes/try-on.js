import { Router } from "express";
import multer from "multer";
import { resolve } from "path";
import fs from "fs";
import crypto from "crypto";
import { GoogleGenerativeAI } from "@google/generative-ai";

const router = Router();

// ---------------------------------------------------------------------------
// Directories
// ---------------------------------------------------------------------------

const uploadDir = resolve(process.cwd(), "uploads");
const resultsDir = resolve(process.cwd(), "public", "results");

for (const dir of [uploadDir, resultsDir]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// ---------------------------------------------------------------------------
// Multer config
// ---------------------------------------------------------------------------

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, and WebP images are allowed"));
    }
  },
});

// ---------------------------------------------------------------------------
// Gemini client
// ---------------------------------------------------------------------------

function getGeminiModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

  const genAI = new GoogleGenerativeAI(apiKey);

  // Must use a model that supports image OUTPUT (gemini-2.5-flash is text-only). Override with GEMINI_TRYON_MODEL if needed.
  const modelId = process.env.GEMINI_TRYON_MODEL || "gemini-2.5-flash-image";
  return genAI.getGenerativeModel({
    model: modelId,
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
    },
  });
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fileToBase64Part(filePath, mimeType) {
  const data = fs.readFileSync(filePath);
  return {
    inlineData: {
      data: data.toString("base64"),
      mimeType,
    },
  };
}

function normalizeImageUrl(imageUrl) {
  if (typeof imageUrl !== "string") return imageUrl;
  const s = imageUrl.trim();
  if (!s) return s;
  if (s.startsWith("//")) return `https:${s}`;
  if (s.startsWith("/")) return `https:${process.env.SHOP || "hydrogen-by-ali.myshopify.com"}${s}`;
  return s;
}

async function urlToBase64Part(imageUrl) {
  const url = normalizeImageUrl(imageUrl);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch product image: ${response.status}`);

  const contentType = response.headers.get("content-type") || "image/jpeg";
  const mimeType = contentType.split(";")[0].trim();
  const buffer = Buffer.from(await response.arrayBuffer());

  return {
    inlineData: {
      data: buffer.toString("base64"),
      mimeType,
    },
  };
}

function saveResultImage(base64Data, mimeType) {
  const ext = mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg";
  const filename = `${crypto.randomUUID()}.${ext}`;
  const filePath = resolve(resultsDir, filename);
  fs.writeFileSync(filePath, Buffer.from(base64Data, "base64"));
  return `/results/${filename}`;
}

// ---------------------------------------------------------------------------
// POST /api/try-on
// ---------------------------------------------------------------------------

const TRYON_PROMPT = `You are a virtual try-on assistant.

I am providing two images:
1. A photo of a person (the customer).
2. A photo of a clothing item / product.

Generate a single realistic image of this person wearing the clothing item from the second image.

Requirements:
- Maintain the person's original body shape, pose, and skin tone.
- Apply the clothing with natural lighting that matches the person's photo.
- Show correct body fit — the garment should conform to the person's proportions.
- Render realistic clothing folds, wrinkles, and draping.
- Keep the person's face, hair, and background unchanged.
- The result should look like a real photograph, not a collage.

Return ONLY the generated image.`;

router.post("/try-on", upload.single("userImage"), async (req, res) => {
  try {
    const userImageFile = req.file;
    const { productImage } = req.body;

    if (!userImageFile) {
      return res.status(400).json({ error: "userImage file is required" });
    }
    if (!productImage) {
      return res.status(400).json({ error: "productImage URL is required" });
    }

    console.log("Processing try-on request:");
    console.log("  User image:", userImageFile.path);
    console.log("  Product image:", productImage);

    const model = getGeminiModel();

    const userPart = fileToBase64Part(userImageFile.path, userImageFile.mimetype);
    const productPart = await urlToBase64Part(productImage);

    const contents = [
      TRYON_PROMPT,
      { text: "Image 1 — the customer:" },
      userPart,
      { text: "Image 2 — the clothing item:" },
      productPart,
    ];

    let result;
    try {
      result = await model.generateContent(contents);
    } catch (genError) {
      if (genError?.status === 429) {
        const raw = genError?.errorDetails?.[2]?.retryDelay ?? "22";
        const retrySec = Math.ceil(parseFloat(String(raw).replace(/s$/, "")) || 22);
        console.warn(`Gemini rate limited (429). Retrying in ${retrySec}s...`);
        await new Promise((r) => setTimeout(r, retrySec * 1000));
        result = await model.generateContent(contents);
      } else {
        throw genError;
      }
    }

    const response = result.response;
    const parts = response.candidates?.[0]?.content?.parts || [];

    let resultImageUrl = null;

    for (const part of parts) {
      if (part.inlineData) {
        resultImageUrl = saveResultImage(
          part.inlineData.data,
          part.inlineData.mimeType
        );
        break;
      }
    }

    if (!resultImageUrl) {
      const textParts = parts.filter((p) => p.text).map((p) => p.text).join(" ");
      console.error("Gemini did not return an image. Text response:", textParts);
      return res.status(502).json({
        error: "AI model did not return an image. Try a different photo.",
        detail: textParts || undefined,
      });
    }

    // Build an absolute URL so the storefront block can display it
    const host = `${req.protocol}://${req.get("host")}`;
    const absoluteUrl = `${host}${resultImageUrl}`;

    console.log("Try-on result:", absoluteUrl);

    return res.json({ resultImage: absoluteUrl });
  } catch (error) {
    console.error("Try-on processing error:", error);

    const is429 = error?.status === 429;
    const isConfig = error?.message?.includes("GEMINI_API_KEY");

    let message;
    if (isConfig) {
      message = "Server configuration error: Gemini API key is missing.";
    } else if (is429) {
      const raw = error?.errorDetails?.[2]?.retryDelay ?? "22";
      const retrySec = Math.ceil(parseFloat(String(raw).replace(/s$/, "")) || 22);
      message = `Image generation rate limit reached. Wait ${retrySec} seconds and try again, or check your Google AI quota: https://ai.google.dev/gemini-api/docs/rate-limits`;
    } else {
      message = "Failed to generate try-on image. Please try again.";
    }

    const body = { error: message };
    if (process.env.NODE_ENV !== "production" && error?.message && !is429) {
      body.detail = error.message;
    }
    return res.status(is429 ? 429 : 500).json(body);
  } finally {
    // Clean up the uploaded file
    if (req.file?.path) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("Failed to clean up upload:", err);
      });
    }
  }
});

export default router;
