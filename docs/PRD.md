# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Project Name:** ZEISS — Agentic AI Image Editor SaaS  
**Version:** 1.0 | **Date:** Dec 14, 2026  
**Vision:** India's First Agentic AI Photo Studio — Upload → Tell in Hinglish → Get Professional Photo Ready

---

## 1. Problem Statement

- Normal users don't know Photoshop — Brightness, Saturation, and Shadow controls are too complex.
- Sellers need Amazon / Meesho / Instagram ready photos but cannot afford a designer (₹500/photo).
- Existing tools like remove.bg only do 1 task; users must juggle 4–5 different tools for 1 photo.
- No tool natively understands Hinglish, voice commands, or Indian festival & passport needs.

## 2. Solution

One unified dashboard where a user uploads a photo, types *"Make it Amazon Ready"* or *"Passport photo bana do"*, and the Agentic AI orchestrates 5–6 steps automatically:

`Remove BG → Enhance → Resize → Add Shadow → Critic Verify → Export`

## 3. Target Users

| User Segment | Core Need | Willingness to Pay |
|---|---|---|
| Meesho / Amazon Sellers | Pure white BG, compliant product listings | Batch + API Plan |
| Students / Job Seekers | Passport sheets, LinkedIn headshots | Headshot Pack |
| YouTubers / Creators | Thumbnails, Instagram posts | Monthly Plan |
| Local Shops | Festival posters, WhatsApp catalog | Festival Pack |
| Designers / Agencies | Batch 100+ images, REST API | Team Plan |

## 4. Success Metrics

- Upload to Download in **< 15 seconds**
- **70%** of new users try Agent Mode on Day 1
- Processing cost **< ₹1/image**, selling price **₹4–5/credit**

## 5. System Architecture

- **Frontend (`client/`)**: React 18 + Vite + Tailwind CSS + shadcn/ui + Zustand + Fabric.js + React Router v6 + Recharts + Sonner + Lucide React.
- **Backend (`server/`)**: Node.js + Express.js + Mongoose + Google OAuth 2.0 + JWT + Cloudinary + Razorpay + Google Gemini 2.0 Flash + Hugging Face (`briaai/RMBG-1.4`) + Replicate + BullMQ / Upstash Redis.
- **Agentic AI Loop**:
  1. **Orchestrator Agent** (`orchestrator.agent.js`): Uses Gemini 2.0 Flash function calling to translate English/Hinglish prompts into an ordered tool pipeline.
  2. **Execution Engine** (`tools.js`): Executes `removeBackground`, `changeBackground`, `upscaleImage`, `resizeImage`, `addText`, `applyFilter`, `magicErase`, `generateBackground`, `addShadow`.
  3. **Critic Agent** (`critic.agent.js`): Evaluates quality criteria (edge fidelity, background purity, framing, readability) and retries once with refined parameters if checks fail.

## 6. Core Workflows

1. **Signup + Credits**: Google OAuth (or Email / Dev Quick Login) → 5 free credits + unique referral code → JWT returned.
2. **Manual BG Removal**: Upload → Credit check (1 credit) → HF RMBG-1.4 → Cloudinary save → Before/After slider → Download.
3. **Agentic AI Mode**: Prompt → Orchestrator Plan → Tool Loop → Critic Verification → Deduct 2 credits → Step-by-step audit + Accept/Regenerate.
4. **Razorpay Checkout**: Create Order → Checkout Popup → HMAC-SHA256 signature verify → Credit wallet top-up + Transaction record.
5. **Batch Processing**: Multi-file upload → BullMQ job → Live status polling → Download ZIP.
6. **Passport Photo Maker**: Remove BG → White/Blue BG → Center-crop 35×45mm (413×531 px @ 300 DPI) → 8-photo 4×6 print sheet export.

## 7. Development Roadmap (6 Weeks)

- **Week 1**: PRD + UI Design + Project Setup (Frontend + Backend + MongoDB + Cloudinary)
- **Week 2**: Auth + Dashboard + Upload + BG Removal (Core MVP)
- **Week 3**: Manual Editor (Filters, Text, Resize, BG Change) + History + Watermark
- **Week 4**: Razorpay + Credits + Pricing + Refer & Earn
- **Week 5**: Agentic AI Mode (Gemini + Tools + Critic Agent) + Batch + Specialized Studio Tools
- **Week 6**: Admin Panel + Testing + Deployment (Vercel + Render) + Demo
