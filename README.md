# AI Virtual Try-On — Shopify App

A Shopify embedded app that lets customers virtually try on products by uploading their photo and generating an AI-powered composite with the product image.

## Project Structure

```
shopify-ai-tryon/
├── shopify.app.toml          # Shopify app configuration
├── package.json              # Root workspace
├── web/
│   ├── index.js              # Express server entry point
│   ├── shopify.js            # Shopify API configuration
│   ├── routes/
│   │   ├── try-on.js         # POST /api/try-on endpoint
│   │   └── products.js       # Product image fetching
│   ├── middleware/
│   │   └── verify-request.js # Session verification
│   └── frontend/
│       ├── src/
│       │   ├── main.jsx      # React entry point
│       │   ├── App.jsx       # App with Polaris + routing
│       │   ├── pages/
│       │   │   ├── HomePage.jsx   # Setup instructions
│       │   │   └── TryOnPage.jsx  # Admin try-on tester
│       │   └── hooks/
│       │       └── useAuthenticatedFetch.js
│       └── vite.config.js
└── extensions/
    └── ai-try-on/
        ├── shopify.extension.toml
        └── blocks/
            └── tryon.liquid  # Theme block for product pages
```

## Prerequisites

- Node.js >= 18
- npm or yarn
- [Shopify CLI](https://shopify.dev/docs/apps/tools/cli) v3+
- A Shopify Partner account and development store

## Setup

1. **Install Shopify CLI globally:**
   ```bash
   npm install -g @shopify/cli
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   # Fill in your SHOPIFY_API_KEY and SHOPIFY_API_SECRET
   ```

4. **Run the app:**
   ```bash
   shopify app dev
   ```

## Backend & API Setup

The backend is the Node/Express server in `web/`. It serves the admin app and the Try-On API.

### 1. Run the backend

**Important:** `shopify app dev` only runs the **theme extension** and preview. It does **not** start the Node backend. You must run the backend yourself.

Use **two terminals**:

**Terminal 1 – Theme extension (Shopify CLI)**  
From the project root:
```bash
shopify app dev
```
Leave this running. It runs the theme app extension and app preview.

**Terminal 2 – Backend (Express API)**  
From the project root:
```bash
npm run backend
```
Or: `cd web && npm run dev`

The backend runs at **http://localhost:3000**. You should see: `Server running on port 3000`.

For the storefront to call it, you need a **public URL** (tunnel) to localhost:3000 — see step 3.

### 2. API endpoints

| Endpoint | Auth | Use |
|----------|------|-----|
| `POST /try-on` | No (CORS for \*.myshopify.com) | **Storefront** — theme block on product pages |
| `POST /api/try-on` | Yes (admin session) | **Admin** — Try-On page inside Shopify admin |

Both accept the same body and return the same response.

**Request:** `multipart/form-data`

| Field          | Type   | Description               |
|----------------|--------|---------------------------|
| `userImage`    | File   | Customer's uploaded photo |
| `productImage` | String | URL of the product image  |

**Response:**

```json
{
  "resultImage": "https://..."
}
```

### 3. Give the storefront your backend URL

The theme block must know where your backend is:

1. Get your **backend URL** (no trailing slash):
   - If `shopify app dev` shows a tunnel URL, use that (e.g. `https://abc123.trycloudflare.com`).
   - Or in **Partner Dashboard** → **Apps** → **AI Virtual Try On** → **App setup**, check **App URL** and use it if it points at your server.
2. In the store: **Online Store** → **Themes** → **Customize** → open a **Product** template.
3. Click the **AI Virtual Try-On** block → in the right sidebar set **Backend API URL** to that URL (e.g. `https://abc123.trycloudflare.com`).
4. **Save** the theme.

Then the block will call `https://your-backend-url/try-on` from your store (e.g. `hydrogen-by-ali.myshopify.com`). CORS is already set to allow `*.myshopify.com`.

### 4. Tunnel so the storefront can reach your backend (required)

Your backend runs on **localhost:3000**. The store runs on **hydrogen-by-ali.myshopify.com**, so the browser must call a **public** URL that forwards to your machine.

1. Install [ngrok](https://ngrok.com/download) (or use Cloudflare Tunnel).
2. With the backend running (`npm run backend`), open a **third** terminal and run:
   ```bash
   ngrok http 3000
   ```
3. Copy the **https** URL ngrok shows (e.g. `https://abc123.ngrok-free.app`).
4. In **Partner Dashboard** → your app → **App setup**, set **App URL** to that URL.
5. In the **theme block** settings, set **Backend API URL** to the same URL.
6. Save. The Try-On button will then call `https://your-tunnel/try-on` and your backend will respond.

## Theme Block Setup

1. Go to **Shopify Admin → Online Store → Themes**
2. Click **Customize** on your active theme
3. Navigate to a **Product page** template
4. Click **Add block** → find **AI Virtual Try-On** under Apps
5. Configure heading, button text, and accent color
6. **Save** and publish

## Integrating Your AI Model

The `web/routes/try-on.js` file contains a placeholder for the AI processing step.
Replace the simulated delay with your actual AI model API call (e.g., Replicate, Stability AI, or a self-hosted model).
