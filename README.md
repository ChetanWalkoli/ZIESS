# ZEISS — Agentic AI Image Editor SaaS

India's First Agentic AI Photo Studio: **Upload → Tell in Hinglish → Get Professional Photo Ready**.

## Features

- **Agentic AI Mode (Orchestrator + Critic Loop)**: Type natural English or Hinglish prompts like *"Make it Amazon Ready"* or *"Passport photo bana do"* — Gemini 2.0 Flash plans a multi-step tool sequence, executes each step, and runs a Critic quality check before returning the final result.
- **Manual Studio Canvas (Fabric.js)**: Adjust brightness, contrast, saturation, exposure, add text overlays, draw, crop presets, apply curated filters, swap backgrounds (solid, gradient, blur, studio backdrops), and export in PNG / JPG / WEBP.
- **One-Click Background Removal**: Powered by Hugging Face `briaai/RMBG-1.4` (with built-in automatic client/server demo fallback when API keys aren't configured).
- **Specialized Studio Tools**:
  - **Passport Photo Maker** (`/tools/passport`) — 35×45mm @ 300 DPI (413×531 px) + 8-up 4×6 print sheet PDF/PNG export
  - **E-Commerce Product Studio** (`/tools/product`) — Pure white Amazon/Meesho/Flipkart 1000×1000 + contact shadow + studio lighting
  - **Thumbnail Maker** (`/tools/thumbnail`) — 1280×720 YouTube / 1080×1080 Instagram bold typography templates
  - **AI Headshot Studio** (`/tools/headshot`) — LinkedIn / Corporate portrait presets
- **Batch Processing** (`/batch`) — Upload multiple photos, process asynchronously via BullMQ + Redis (with in-memory queue fallback locally), track live progress, and download a ZIP archive.
- **Razorpay Credits & Referral System** (`/pricing`) — INR credit packs, coupon codes (`WELCOME50`), referral bonuses, and Razorpay HMAC-SHA256 verification.
- **Admin Dashboard** (`/admin`) — Real-time platform stats, Recharts analytics, user credit management, and coupon creation.
- **Developer API Docs** (`/api-docs`) — Public REST API key generation and endpoint reference.

## Project Structure

```
ZEISS/
├── client/          # React 18 + Vite + Tailwind CSS + shadcn/ui + Zustand + Fabric.js
├── server/          # Node.js + Express + Mongoose + Gemini + HF + Razorpay + BullMQ
├── docs/
│   ├── PRD.md       # Complete Product Requirements Document
│   └── API_DOCS.md  # REST API Reference
└── README.md
```

## Quick Start (Zero-Config Local Dev Mode)

ZEISS automatically runs in **Smart Dev Fallback Mode** when external API keys (MongoDB, Cloudinary, Google OAuth, Gemini, Hugging Face, Razorpay, Redis) are not configured in `.env`. You can test the complete app — login, upload, BG removal, Hinglish Agent chat, canvas editing, batch ZIP, Razorpay test checkout, and Admin panel — immediately!

### 1. Start the Backend
```bash
cd server
npm install
npm run dev
```
Backend runs on `http://localhost:5000`.

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

### 3. Production / Real Integrations
Copy `.env.example` to `.env` in both `server/` and `client/` and fill in your credentials for MongoDB Atlas, Google OAuth, Cloudinary, Gemini 2.0 Flash, Hugging Face, Replicate, Razorpay, and Upstash Redis. Each service automatically switches from local fallback to the live provider as soon as its env vars are present.

### 4. React Bits Pro Registry (`REACTBITS_LICENSE_KEY`)
`client/components.json` is pre-configured with the `@reactbits-pro` registry using the `REACTBITS_LICENSE_KEY` environment variable (never hardcoded):

```bash
export REACTBITS_LICENSE_KEY=your_license_key
cd client
npx shadcn@latest add @reactbits-pro/gallery-6
```

If `REACTBITS_LICENSE_KEY` is not set, ZEISS automatically uses the built-in local fallback block at `client/src/components/blocks/Gallery6.jsx` alongside the WebGL2 `GridDistortion` (Footer) and `LaserFlow` (Final CTA) components with full `prefers-reduced-motion` and static CSS fallbacks.
