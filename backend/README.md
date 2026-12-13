# AniMatch Backend

Express.js API server for AniMatch — proxies and caches AI-powered filler lookups, natural-language vibe matching, and similar-anime recommendations via Groq while keeping `GROQ_API_KEY` server-side only.

---

## Architecture

```
backend/
├── app.js              # Express app factory (CORS, security headers, rate limits, routes)
├── server.js           # HTTP server entry point
├── routes/
│   ├── filler.js       # GET /api/filler-check?anime=...
│   └── ai.js           # GET /api/health, /api/vibe, /api/recommend
├── utils/
│   ├── cache.js        # Bounded in-memory TTL + LRU cache
│   ├── groqClient.js   # Groq API client with timeout & compound-mini -> compound failover
│   └── validators.js   # Input sanitization, validation & filler payload normalization
├── .env.example
└── package.json
```

---

## Endpoints

| Method & Path | Query Params | Description |
|---|---|---|
| `GET /` | — | Service status & endpoint list |
| `GET /api/health` | — | Server uptime, `aiConfigured` flag, and cache hit/miss stats |
| `GET /api/filler-check` | `anime` (2–100 chars) | Returns filler breakdown JSON (cached 1 hr; Groq `compound-mini` → `compound`) |
| `GET /api/vibe` | `q` (3–180 chars) | Translates a mood/vibe description into genres & anime recommendations |
| `GET /api/recommend` | `anime` (2–100 chars) | Suggests 5 similar anime with short reasons |

---

## Setup & Scripts

```bash
cd backend
npm install
```

Create `.env` from `.env.example`:

```env
GROQ_API_KEY=your_groq_api_key_here
PORT=5000
```

Run commands:

```bash
npm run dev    # Start with file watching (node --watch server.js)
npm start      # Production start
npm test       # Run backend unit & route integration tests
```

---

## Security & Caching

- **CORS Allowlist**: Permits `https://animatch-hazel.vercel.app` and `http://localhost` / `http://127.0.0.1` dev origins; rejects others with `403`.
- **Rate Limiting**: `120` requests per IP / 15 min globally; `15` requests per IP / min on AI routes.
- **Headers**: Sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy: strict-origin-when-cross-origin`.
- **Caching**: `TTLCache` stores normalized AI JSON responses for 1 hour (up to 300 entries, LRU eviction) to reduce latency and Groq usage.
