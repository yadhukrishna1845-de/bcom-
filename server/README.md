# SANTA AI Backend Server (`B.Com Career Lab`)

Secure Node.js + Express + Google Gemini (`@google/genai`) API server powering **SANTA AI** (Smart Academic Navigator & Teaching Assistant).

---

## 1. Backend Architecture
- `src/config/env.js` — Loads `.env` with `dotenv` and validates required configuration at startup.
- `src/config/gemini.js` — Wraps `@google/genai` (`GoogleGenAI`) with request timeout and normalized quota/auth error handling.
- `src/middleware/rateLimiter.js` — IP-based request throttling (`express-rate-limit`).
- `src/middleware/requestValidation.js` — Strict Zod validation enforcing Content-Type, max message length, history window, and context whitelist.
- `src/services/contextBuilder.js` & `promptBuilder.js` — Builds sanitized page context and non-editable backend Hint-First pedagogy prompts.
- `src/routes/healthRoutes.js` & `chatRoutes.js` — Exposes `/api/health` and `/api/chat`.

---

## 2. Prerequisites & Local Setup
- Node.js **22+** (verified on Node `v26.15.0`)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

```bash
cd server
npm install
cp .env.example .env
# Edit server/.env and insert your real GEMINI_API_KEY
```

---

## 3. Environment Variables
See `server/.env.example`:
- `GEMINI_API_KEY`: Required Gemini API key (never committed to Git, never exposed to browser).
- `GEMINI_MODEL`: Text model identifier (default `gemini-2.5-flash`).
- `PORT`: Server port (default `5000`; automatically supplied by Render in production).
- `NODE_ENV`: `development` or `production`.
- `CLIENT_ORIGIN`: Comma-separated allowed frontend origin(s), e.g., `https://your-site.onrender.com` (never use `*` in production).
- `RATE_LIMIT_WINDOW_MS`: Window in ms (default `60000`).
- `RATE_LIMIT_MAX`: Max requests per IP per window (default `15`).
- `MAX_MESSAGE_LENGTH`: Max characters per prompt (default `4000`).
- `MAX_HISTORY_MESSAGES`: Max conversation messages sent (default `12`).
- `GEMINI_TIMEOUT_MS`: Upstream model timeout in ms (default `25000`).

---

## 4. Running Locally & Testing
```bash
# Start backend API server
npm start
# Or watch mode:
npm run dev
# Run mocked unit & HTTP integration tests (does not consume API quota):
npm test
```

---

## 5. API Endpoints

### `GET /api/health`
Response (`200 OK`):
```json
{ "success": true, "status": "healthy", "service": "SANTA AI" }
```

### `POST /api/chat`
Request:
```json
{
  "message": "Why is Cash debited when capital is introduced?",
  "sessionId": "session-123",
  "history": [],
  "context": {
    "page": "/labs/accounting-journal-ledger",
    "pageType": "lab",
    "labId": "accounting-journal-ledger",
    "labName": "Journal & T-Ledger Simulator",
    "difficulty": "easy",
    "hintLevel": 1
  }
}
```
Response (`200 OK`):
```json
{
  "success": true,
  "reply": "...",
  "sessionId": "session-123",
  "usage": { "remainingRequests": 14 },
  "disclaimer": "SANTA AI provides educational assistance..."
}
```

### Error Codes
- `400 INVALID_REQUEST / MALFORMED_JSON`
- `415 INVALID_CONTENT_TYPE`
- `429 RATE_LIMITED / GEMINI_RATE_LIMITED`
- `502 GEMINI_ERROR / EMPTY_RESPONSE`
- `503 API_UNAVAILABLE` (missing/invalid `GEMINI_API_KEY`)
- `504 TIMEOUT`

---

## 6. Deploying on Render.com
1. Create a new **Web Service** on Render pointing to the GitHub repo.
2. Set **Root Directory**: `server`
3. Set **Build Command**: `npm install`
4. Set **Start Command**: `npm start`
5. Set **Health Check Path**: `/api/health`
6. Add Environment Variables (`GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `NODE_ENV=production`, `CLIENT_ORIGIN=https://<your-frontend-url>`).
7. On the Static Site frontend service, configure `VITE_API_BASE_URL=https://<your-santa-backend>.onrender.com` before `npm run build`.

---

## 7. Security & Troubleshooting
- `trust proxy` activates when `NODE_ENV=production` so Render reverse proxies preserve real client IPs for rate limiting.
- **Cors Error (`403`)**: Ensure `CLIENT_ORIGIN` in `server/.env` matches the exact protocol + domain of the frontend without a trailing slash.
- **Startup Exits Immediately**: Ensure `GEMINI_API_KEY` is populated inside `server/.env` (or Render dashboard env vars).
