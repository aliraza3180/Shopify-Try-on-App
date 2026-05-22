import { resolve } from "path";
import express from "express";
import compression from "compression";
import cors from "cors";
import serveStatic from "serve-static";
import shopify from "./shopify.js";
import tryOnRoutes from "./routes/try-on.js";
import productRoutes from "./routes/products.js";

const PORT = parseInt(process.env.BACKEND_PORT || process.env.PORT || "3000", 10);
const STATIC_PATH =
  process.env.NODE_ENV === "production"
    ? `${process.cwd()}/frontend/dist`
    : `${process.cwd()}/frontend/`;

const app = express();

app.get(shopify.config.auth.path, shopify.auth.begin());
app.get(
  shopify.config.auth.callbackPath,
  shopify.auth.callback(),
  shopify.redirectToShopifyOrAppRoot()
);
app.post(
  shopify.config.webhooks.path,
  shopify.processWebhooks({ webhookHandlers: {} })
);

app.use("/api/*", shopify.validateAuthenticatedSession());

app.use(express.json());

app.use("/api", tryOnRoutes);
app.use("/api", productRoutes);

// Public storefront endpoint (no session) — for theme block on product pages
const storefrontCors = cors({
  origin: (origin, cb) => {
    if (!origin || /\.myshopify\.com$/.test(origin)) cb(null, true);
    else cb(null, false);
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
});
app.use("/try-on", storefrontCors);
app.options("/try-on", storefrontCors);
app.use("/", tryOnRoutes);

app.use(shopify.cspHeaders());
app.use(compression());

// Serve generated try-on result images
app.use("/results", serveStatic(resolve(process.cwd(), "public", "results"), { index: false }));

app.use(serveStatic(STATIC_PATH, { index: false }));

app.use("/*", shopify.ensureInstalledOnShop(), async (_req, res) => {
  return res.set("Content-Type", "text/html").send(
    `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="shopify-api-key" content="${process.env.SHOPIFY_API_KEY}" />
    <script src="https://cdn.shopify.com/shopifycloud/app-bridge.js"></script>
    ${
      process.env.NODE_ENV === "production"
        ? `<link rel="stylesheet" href="/assets/index.css" />`
        : ""
    }
  </head>
  <body>
    <div id="app"></div>
    ${
      process.env.NODE_ENV === "production"
        ? `<script type="module" src="/assets/index.js"></script>`
        : `<script type="module" src="http://localhost:${process.env.FRONTEND_PORT || 5173}/@vite/client"></script>
           <script type="module" src="http://localhost:${process.env.FRONTEND_PORT || 5173}/src/main.jsx"></script>`
    }
  </body>
</html>`
  );
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
