# Contributing to AniMatch

First off, thank you for considering contributing to **AniMatch**! 🎉

Below is a quick guide to getting your development environment up and running.

---

## Project Architecture Overview

AniMatch follows a **vanilla-first architecture**:
- **Frontend**: Pure HTML5, CSS3, and ES6 JavaScript — no frameworks (React/Vue/Svelte) or bundlers (Vite/Webpack) required.
- **Core Layer**:
  - `js/core/api.js` — `AniAPI` dual-provider engine (Jikan API v4 + AniList GraphQL failover + `sessionStorage` cache)
  - `js/core/store.js` — `AniStore` (`localStorage` Watchlist, episode progress, search history, JSON export/import)
  - `js/core/ui.js` — `AniUI` (Watchlist drawer, `Ctrl+K` Command Palette, toast notifications, safe card builder)
  - `js/core/modal.js` — Shared cyberpunk detail modal (`openAnimeModal`, trailers, Similar Anime)
- **Backend**: Modular Node.js/Express app (`backend/app.js` + `backend/server.js`) with TTL/LRU caching and Groq AI proxy routes.

---

## Folder Structure

```
animatch/
├── index.html, filler.html, genres.html, yearwise.html
├── manifest.webmanifest, package.json
├── css/
│   ├── base/        # Global tokens & navigation bar
│   ├── pages/       # Page-specific stylesheets
│   └── components/  # Modal, global UI drawer/palette & mobile responsive rules
├── js/
│   ├── core/        # api.js, store.js, ui.js, modal.js
│   ├── pages/       # app.js, filler.js, genres.js, yearwise.js
│   └── utils/       # easter-egg.js
├── data/            # Local pre-scraped filler dataset (fillers.json)
├── backend/         # Express app factory, routes (filler, ai), utils (cache, groqClient, validators)
├── scripts/         # Dev static server (dev-server.mjs) & scraper (scraper.py)
├── tests/           # Node test runner suites (backend, frontend, ui_e2e)
└── assets/          # Favicon, logo & screenshots
```

---

## Local Development Setup

### 1. Clone the repository
```bash
git clone https://github.com/aruu28249-boop/animatch.git
cd animatch
```

### 2. Run the Frontend
Start the built-in zero-dependency static server:

```bash
npm start
```

This serves the site at `http://127.0.0.1:4173`.

### 3. Run the Backend (Optional)
Required only when testing AI filler lookups, Vibe Oracle, or AI recommendations:

```bash
cd backend
npm install
```

Create `backend/.env` (see `backend/.env.example`):
```env
GROQ_API_KEY=your_groq_api_key_here
PORT=5000
```

Start the server:
```bash
npm run dev
```

### 4. Run Automated Tests
From the root directory:
```bash
npm test
```

---

## Contribution Guidelines

1. **Keep it Vanilla**: Avoid introducing external JS frameworks or heavy build dependencies for frontend code.
2. **Preserve API Contracts**: All methods on `AniAPI` in `js/core/api.js` return normalized Jikan-compatible objects.
3. **Safe DOM Rendering**: Use `textContent` and `document.createElement` instead of interpolating untrusted API strings into `innerHTML`.
4. **Test Local & AI Fallbacks**: Ensure changes pass `npm test` and work for both local data and fallback providers.
5. **Style Conventions**: Maintain dark cyberpunk styling, accessible contrast/focus rings, and Bebas Neue / Rajdhani / Space Mono typography.

---

## Submitting Pull Requests

1. Fork the repo and create your feature branch: `git checkout -b feature/awesome-feature`
2. Run `npm test` and ensure all tests pass.
3. Commit your changes with a clear message: `git commit -m "Add awesome feature"`
4. Push to the branch: `git push origin feature/awesome-feature`
5. Open a Pull Request on GitHub.
