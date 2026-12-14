# ZEISS REST API Documentation

Base URL (local): `http://localhost:5000/api`  
Authentication: `Authorization: Bearer <JWT_TOKEN>` (or `x-api-key: <API_KEY>` for `/api/v1/*` developer routes)

---

## 1. Health & Mode

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Returns server health and active provider modes (`live` vs `fallback`) |

## 2. Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/google` | Public | Verify Google ID Token (or dev demo profile) and return JWT + user |
| `POST` | `/api/auth/register` | Public | Register with email & password (+ optional `referralCode`) |
| `POST` | `/api/auth/login` | Public | Login with email & password |
| `GET` | `/api/auth/me` | JWT | Fetch authenticated user profile & credit balance |
| `POST` | `/api/auth/logout` | JWT | Acknowledge logout |
| `POST` | `/api/auth/api-keys` | JWT | Generate a new developer API key |
| `GET` | `/api/auth/api-keys` | JWT | List user's active developer API keys |

## 3. Image Operations (`/api/image`)

| Method | Endpoint | Auth | Credits | Description |
|---|---|---|---|---|
| `POST` | `/api/image/upload` | JWT | 0 | Upload image (`multipart/form-data` `image` or JSON `{ imageUrl, imageData }`) |
| `POST` | `/api/image/remove-bg` | JWT | 1 | Remove background via Hugging Face RMBG-1.4 |
| `POST` | `/api/image/edit` | JWT | 0 | Save manual canvas edits, filters, resize, background swap, or watermarked export |
| `GET` | `/api/image/history` | JWT | 0 | Fetch user's creation history (supports `?type=` & `?search=`) |
| `DELETE` | `/api/image/:id` | JWT | 0 | Delete an image record |
| `GET` | `/api/image/:id/download` | JWT | 0 | Download processed image file |

## 4. Agentic AI Mode (`/api/agent`)

| Method | Endpoint | Auth | Credits | Description |
|---|---|---|---|---|
| `POST` | `/api/agent/chat` | JWT | 2 | Run Orchestrator → Tools → Critic pipeline on `{ imageId, prompt }` |
| `POST` | `/api/agent/quick-prompt` | JWT | 2 | Execute curated preset workflows (`amazon`, `passport`, `diwali`, `thumbnail`, `headshot`, `meesho`) |

## 5. Payments & Credits (`/api/payment`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/payment/packs` | Public | List available INR credit packs |
| `POST` | `/api/payment/validate-coupon` | JWT | Validate coupon code (e.g. `WELCOME50`) |
| `POST` | `/api/payment/create-order` | JWT | Create Razorpay order `{ packId, couponCode? }` |
| `POST` | `/api/payment/verify` | JWT | Verify Razorpay signature (`HMAC-SHA256`) and credit user wallet |
| `GET` | `/api/payment/history` | JWT | List user's payment transactions |

## 6. Batch Processing (`/api/batch`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/batch/upload` | JWT | Upload up to 25 images + `operation` (`bg-remove`, `amazon`, `passport`, `upscale`) |
| `GET` | `/api/batch` | JWT | List user's batch jobs |
| `GET` | `/api/batch/:id/status` | JWT | Poll job progress (`completed / total`, item URLs, `zipUrl`) |
| `GET` | `/api/batch/:id/download` | JWT | Download compiled ZIP archive of processed images |

## 7. Admin (`/api/admin`) — Requires `isAdmin: true`

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/admin/stats` | Platform metrics (users, images, revenue, daily usage chart data) |
| `GET` | `/api/admin/users` | Paginated/searchable user list |
| `POST` | `/api/admin/add-credits` | Grant or adjust credits `{ userId, credits, reason }` |
| `GET` | `/api/admin/coupons` | List all coupons |
| `POST` | `/api/admin/coupon` | Create a new discount coupon `{ code, discountPercent, maxUse, expiry }` |

## 8. Public Developer API (`/api/v1`) — Requires `x-api-key`

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/remove-bg` | Programmatic background removal |
| `POST` | `/api/v1/agent` | Programmatic Hinglish/English agent pipeline |
