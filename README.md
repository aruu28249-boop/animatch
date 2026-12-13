```
                                                                                
  █████╗ ███╗   ██╗██╗███╗   ███╗ █████╗ ████████╗ ██████╗██╗  ██╗
 ██╔══██╗████╗  ██║██║████╗ ████║██╔══██╗╚══██╔══╝██╔════╝██║  ██║
 ███████║██╔██╗ ██║██║██╔████╔██║███████║   ██║   ██║     ███████║
 ██╔══██║██║╚██╗██║██║██║╚██╔╝██║██╔══██║   ██║   ██║     ██╔══██║
 ██║  ██║██║ ╚████║██║██║ ╚═╝ ██║██║  ██║   ██║   ╚██████╗██║  ██║
 ╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝╚═╝     ╚═╝╚═╝  ╚═╝   ╚═╝    ╚═════╝╚═╝  ╚═╝
                                                                                
        PICK A MOOD  ·  MIX A GENRE  ·  SKIP THE FILLER  ·  TRACK YOUR LIST
```

> **A dark, cyberpunk anime discovery engine — mood & voice vibe search, dual-genre mixing, hidden gems, filler detection, year rankings, and persistent watchlist powered by Jikan + AniList + Groq AI.**

[![Vercel](https://img.shields.io/badge/Deployed-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://animatch-hazel.vercel.app/)
[![HTML5](https://img.shields.io/badge/HTML-5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS-3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![AniList](https://img.shields.io/badge/AniList-GraphQL-02A9FF?style=flat-square)](https://anilist.co)
[![Groq](https://img.shields.io/badge/Groq-compound--mini-FF6B35?style=flat-square)](https://groq.com)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square&logo=opensourceinitiative&logoColor=white)](LICENSE)

---

## Preview

![AniMatch Home](assets/screenshots/homepage.png)
*Home — discovery modes, 12-mood selector, Anime of the Day, vibe/voice search, and live seasonal ticker*

![AniMatch Filler Checker](assets/screenshots/filler-checker.png)
*Filler Checker — total/canon/filler breakdown, visual ratio bar, episode map, and AI fallback*

![AniMatch Genre Mixer](assets/screenshots/genre-mixer.png)
*Genre Mixer — pick two genres, sort/filter crossovers, or spin a random mix*

---

## What It Does

AniMatch is a zero-framework anime discovery suite built with vanilla HTML, CSS, and ES6 JavaScript on the frontend, paired with a modular Node.js/Express backend that caches and proxies AI lookups via Groq. It brings together everything needed to pick and track your next show in one fast interface:

- **Dual-provider API engine** (`js/core/api.js`): Jikan v4 primary with automatic silent failover to AniList GraphQL (including proper `genre_in` vs `tag_in` mapping) and 30-minute `sessionStorage` caching.
- **Persistent local Watchlist & Command Palette** (`js/core/store.js`, `js/core/ui.js`): accessible from every page without creating an account.
- **Interactive Anime Detail Modal** (`js/core/modal.js`): trailers, synopses, studios, Watchlist controls, filler deep-links, and Similar Anime recommendations.

---

## Features

### Discovery Hub & Mood Search (`index.html`)

- **Discovery Modes**: Switch between **Trending**, **💎 Hidden Gems** (high score, under-watched), **📡 Airing Now**, and **🎲 Roulette** (random top-rated anime picker).
- **12 Moods + Smart Vibe Search**: Click a mood (`Hype`, `Mind Games`, `Dark`, `Romantic`, `Happy`, `Chill`, `Motivated`, `Sad`, `Sci-Fi`, `Isekai`, `Mystery`, `Music`) or type natural text (`"sad at 3am"`, `"cyberpunk thriller"`, `"cowboy bebop"`). Word-boundary scoring prevents false keyword hits, multi-word vibes can query the backend **AI Vibe Oracle** (`/api/vibe`), and **Voice Search** uses the browser's Web Speech API.
- **Anime of the Day & Live Ticker**: Daily deterministic pick from the current top 25 (with quick `+ WATCHLIST` toggle) plus a live ticker populated from currently airing releases and recent search history chips.

### Persistent Watchlist & Command Palette (All Pages)

- **Slide-Over Watchlist Drawer (`★ LIST`)**: Track titles under `Watching`, `Plan to Watch`, `Completed`, or `Dropped`, increment/decrement episode progress (auto-updating status on completion), view watch stats, and **Export / Import JSON** backups (`localStorage`).
- **Command Palette (`Ctrl+K` or `/`)**: Jump across pages, trigger discovery modes, open your watchlist, or search/filler-check any title directly from the keyboard.

### Anime Detail Modal (All Pages)

Click any card, podium item, or Anime of the Day across any page to open the cyberpunk detail overlay:

- Cover poster, banner strip, score, episode count, format, airing status, studio, duration, and release year
- Embedded privacy-enhanced YouTube trailer (auto-stops on close)
- Full synopsis, genre chips, and external AniList / MyAnimeList link
- Inline **Watchlist status & episode progress controls**
- **Check Filler Guide →** deep-link straight into `filler.html?anime=...`
- **Similar Anime** strip powered by AniList / Jikan recommendations

### Filler Checker (`filler.html`)

Search any series for total episodes, canon/mixed/filler counts, filler percentage, grouped episode ranges, and skip advice:

1. **Local DB** (`data/fillers.json`, 26 pre-scraped series) — instant zero-network lookup with a browseable directory and live autocomplete dropdown.
2. **Smart Fuzzy + Alias Matching** — handles typos (`"narutto"`, `"blech"`), punctuation (`"Haikyu!!"`), and common abbreviations (`aot`, `jjk`, `op`, `fmab`, `hxh`, `mha`, `dbz`, `csm`, `sao`).
3. **Visual Ratio Bar, Episode Map & Export** — color-coded Canon/Mixed/Filler progress bar, toggleable **Episode Map** grid alongside grouped ranges, and one-click **Copy Skip List**.
4. **AI Backend Fallback** — Groq `compound-mini` → `compound` with server-side caching for anything outside the local dataset.

### Genre Mixer (`genres.html`)

- Pick primary and secondary genres across 20 genres/tags or launch one of **10 Legendary Combos** (or **🎲 RANDOM** for a surprise crossover).
- Sort by **Top Score**, **Most Popular**, or **Newest**, filter by **All / TV / Movie**, paginate with **Load More**, and share mixes via `?g1=&g2=` URL parameters.

### Year-Wise Rankings (`yearwise.html`)

- Explore top anime from **1980 to 2026** using arrow buttons, the year range slider, keyboard `←`/`→` arrows, or quick-jump decade pills.
- Filter by **Format** (`TV`, `Movies`, `All`) and **Season** (`Winter`, `Spring`, `Summer`, `Fall`), view the gold/silver/bronze Top 3 podium + Top 10 list, and open any entry in the detail modal.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML5, CSS3 (modular tokens & components), ES6 JavaScript |
| Anime Data | **Jikan API v4** primary + **AniList GraphQL** automatic failover |
| Client Persistence | `sessionStorage` (30-min API cache with quota eviction) + `localStorage` (Watchlist & history) |
| Backend | **Node.js 18+ / Express** (`backend/app.js`, `backend/server.js`) |
| AI Engine | **Groq** (`groq/compound-mini` → `groq/compound`) with TTL/LRU server cache |
| Testing | Built-in Node.js test runner (`node --test`) across backend, frontend logic, and DOM/E2E tests |
| Hosting | Vercel (static frontend) + Render (Express backend) |

---

## Project Structure

```
animatch/
├── index.html                  # Home — Discovery modes, Moods, Vibe/Voice search
├── filler.html                 # Filler Checker — Local DB + AI fallback + Episode Map
├── genres.html                 # Genre Mixer — Dual-genre crossovers + Sort/Format filters
├── yearwise.html               # Year Rankings — 1980–2026 podium & seasonal filters
├── manifest.webmanifest        # PWA web app manifest
├── package.json                # Root dev server & test scripts
│
├── assets/
│   ├── favicon.svg
│   ├── logo.png
│   └── screenshots/
│
├── css/
│   ├── style.css               # Master stylesheet entry point
│   ├── base/                   # base.css, nav.css
│   ├── pages/                  # home.css, filler.css, genres.css, yearwise.css
│   └── components/             # modal.css, ui.css, mobile.css
│
├── js/
│   ├── core/
│   │   ├── api.js              # Dual-provider engine (Jikan + AniList) + cache
│   │   ├── store.js            # Persistent Watchlist, progress & history (localStorage)
│   │   ├── ui.js               # Watchlist drawer, Command Palette (Ctrl+K), toasts, cards
│   │   └── modal.js            # Shared detail modal, trailer, watchlist & similar anime
│   ├── pages/
│   │   ├── app.js              # Home logic
│   │   ├── filler.js           # Filler fuzzy/alias matcher, ratio bar, episode map
│   │   ├── genres.js           # Genre Mixer logic
│   │   └── yearwise.js         # Year Rankings logic
│   └── utils/
│       └── easter-egg.js       # Konami code easter egg
│
├── data/
│   └── fillers.json            # Pre-scraped filler dataset (26 series)
│
├── backend/
│   ├── app.js                  # Express app factory (CORS, headers, rate limits, routes)
│   ├── server.js               # HTTP server entry point
│   ├── routes/
│   │   ├── filler.js           # GET /api/filler-check
│   │   └── ai.js               # GET /api/health, /api/vibe, /api/recommend
│   ├── utils/
│   │   ├── cache.js            # In-memory TTL + LRU cache
│   │   ├── groqClient.js       # Groq API client with timeout & model failover
│   │   └── validators.js       # Input sanitization, validation & payload normalization
│   ├── .env.example
│   ├── README.md
│   └── package.json
│
├── scripts/
│   ├── dev-server.mjs          # Zero-dependency static dev server (http://127.0.0.1:4173)
│   └── scraper.py              # One-time filler data scraper
│
└── tests/
    ├── backend.test.mjs        # Cache, validators, CORS, and Express route tests
    ├── frontend.test.mjs       # Schema, HTML refs, AniAPI, AniStore, filler & mood tests
    └── ui_e2e.test.mjs         # API failover, modal, watchlist drawer & palette DOM tests
```

---

## Quick Start

### 1. Run Frontend Locally

```bash
git clone https://github.com/aruu28249-boop/animatch.git
cd animatch
npm start
```

Open `http://127.0.0.1:4173/index.html` in your browser. Mood search, Hidden Gems, Genre Mixer, Year Rankings, Watchlist, and the 26-series local Filler DB all work without the backend.

### 2. Run Backend (Optional — required for AI filler/vibe/recommend endpoints)

```bash
cd backend
npm install
```

Create `backend/.env` (see `backend/.env.example`):

```env
GROQ_API_KEY=your_groq_api_key_here
PORT=5000
```

```bash
npm run dev    # development (watch mode)
npm start      # production
```

> Get a free Groq API key at [console.groq.com](https://console.groq.com)

### 3. Run Automated Tests

From the repository root:

```bash
npm test
```

Run backend tests alone:

```bash
npm run test:backend
```

---

## Backend API & Security

| Endpoint | Description |
|---|---|
| `GET /` | Service metadata & endpoint directory |
| `GET /api/health` | Status, uptime, AI configuration status, and cache stats |
| `GET /api/filler-check?anime=NAME` | Cached AI filler episode breakdown (Groq `compound-mini` → `compound`) |
| `GET /api/vibe?q=DESCRIPTION` | Natural-language Vibe Oracle recommendations & genres |
| `GET /api/recommend?anime=NAME` | Similar anime recommendations with reasons |

Security layers in `backend/app.js` and `backend/utils/validators.js`:
- **CORS allowlist**: `animatch-hazel.vercel.app` and `localhost` / `127.0.0.1` origins only (`403` otherwise).
- **Rate limiting**: `120` requests / 15 min global; `15` requests / min per AI route.
- **Security headers**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`.
- **Sanitization & clamping**: Regex input cleaning, length limits, and server-side validation of AI JSON fields.

---

## Deploy

### Frontend — Vercel
Push to GitHub and import the repo on [vercel.com](https://vercel.com). No build step or env vars needed.

### Backend — Render
1. New Web Service → connect repo → set Root Directory to `backend`
2. Build Command: `npm install` · Start Command: `npm start`
3. Add env var: `GROQ_API_KEY`

---

## Roadmap

### Shipped ✅

- [x] Mood-based search (12 moods) with word-boundary scoring & **AI Vibe Oracle**
- [x] Discovery modes: **Trending**, **Hidden Gems**, **Airing Now**, and **Random Roulette**
- [x] **Voice-based vibe search** via Web Speech API
- [x] **Persistent Watchlist** (`localStorage`) with episode tracker, slide-over drawer & JSON export/import
- [x] **Command Palette (`Ctrl+K` / `/`)** & toast notifications across all pages
- [x] Daily deterministic Anime of the Day with quick Watchlist save
- [x] Filler Checker — local DB (26 shows), Levenshtein + alias matching, visual ratio bar, Episode Map, Copy Skip List & Groq AI fallback
- [x] Genre Mixer — 20 genres/tags, 10 legendary combos, random mix, sort/format filters & shareable URLs
- [x] Year-Wise Rankings (`1980–2026`) with slider, era badge, format/season filters & keyboard navigation
- [x] Interactive Anime Detail Modal — trailer, synopsis, studio, Watchlist controls, filler link & **Similar Anime** recommendations
- [x] Dual-provider API engine (Jikan primary, AniList GraphQL failover, 30-min cache)
- [x] Automated Node.js test suite (`npm test`) & GitHub Actions CI

---

## License

MIT — see [LICENSE](LICENSE).

---

## Acknowledgements

- [Jikan API v4](https://jikan.moe) & [AniList GraphQL API](https://anilist.gitbook.io/anilist-apiv2-docs/) — anime metadata, trailers, studios, recommendations
- [animefillerlist.com](https://www.animefillerlist.com/) — filler episode dataset source
- [Groq](https://groq.com) — AI filler, vibe & recommendation endpoints
- Fonts: Bebas Neue, Rajdhani, Space Mono via Google Fonts
- Hosted on [Vercel](https://vercel.com) + [Render](https://render.com)

---

<div align="center">

**If this saved you 40 minutes of scrolling, drop a ⭐ — it helps people find the project.**

</div>
