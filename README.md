```
                                                                                
  █████╗ ███╗   ██╗██╗███╗   ███╗ █████╗ ████████╗ ██████╗██╗  ██╗
 ██╔══██╗████╗  ██║██║████╗ ████║██╔══██╗╚══██╔══╝██╔════╝██║  ██║
 ███████║██╔██╗ ██║██║██╔████╔██║███████║   ██║   ██║     ███████║
 ██╔══██║██║╚██╗██║██║██║╚██╔╝██║██╔══██║   ██║   ██║     ██╔══██║
 ██║  ██║██║ ╚████║██║██║ ╚═╝ ██║██║  ██║   ██║   ╚██████╗██║  ██║
 ╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝╚═╝     ╚═╝╚═╝  ╚═╝   ╚═╝    ╚═════╝╚═╝  ╚═╝
                                                                                
        PICK A MOOD  ·  MIX A GENRE  ·  SKIP THE FILLER  ·  WATCH SOMETHING
```

> **A dark, chaotic anime discovery engine — mood search, genre mixing, filler detection, and anime detail previews powered by AniList + Groq AI.**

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
*Home — mood selector, Anime of the Day, free-text vibe search, and a scrolling live ticker*

![AniMatch Filler Checker](assets/screenshots/filler-checker.png)
*Filler Checker — total/canon/filler episode breakdown for any series*

![AniMatch Genre Mixer](assets/screenshots/genre-mixer.png)
*Genre Mixer — pick two genres, get anime that satisfy both*

---

## What It Does

AniMatch is an anime discovery site built with vanilla HTML, CSS, and JavaScript on the frontend, and a lightweight Node.js/Express backend that securely proxies AI-powered filler lookups via Groq. It exists because finding what to watch is harder than it should be: genre filters don't capture *mood*, long-running shows hide hundreds of filler episodes, and most "recommended for you" engines are a black box.

AniMatch fixes that with four focused tools — all backed by a **dual-provider API engine** (AniList GraphQL primary + Jikan when available) with automatic silent failover, instant client-side caching, and a **cyberpunk anime detail modal** for every card across all four pages.

---

## Features

### Mood-Based Search

Type how you feel instead of picking from a genre dropdown — `"sad at 3am"`, `"brain off only fights"`, `"main character energy"`. A keyword-to-mood map translates free text into genre-weighted queries. Results load with glowing skeleton shimmer cards and are cached for 30 minutes so repeat searches are instant. The homepage also surfaces a daily **Anime of the Day**, deterministically picked from the current Top 25, and clickable to open the detail modal.

### Anime Detail Modal

Click **any** anime card on any page — Home, Genre Mixer, Year Rankings, or Filler Checker — to open a full-screen cyberpunk detail overlay showing:

- **Cover poster, score badge, episode count, format, and airing status**
- **Animation studio and release year**
- **Embedded YouTube trailer** (privacy-enhanced player, auto-stops on close)
- **Full synopsis** with custom scrollbar
- **Genre chips** and a direct link to the anime's AniList / MyAnimeList page

Dismiss with the `✕` button, clicking the backdrop, or pressing `Esc`.

### Filler Checker

Search any series and get a full breakdown: total episodes, canon count, filler count, filler percentage, episode ranges, and an AI-generated skip recommendation. The lookup uses a three-step fallback:

1. **Local DB** (`data/fillers.json`, 26 pre-scraped series) — instant, zero network call
2. **AI backend** (Groq `compound-mini` → `compound` fallback via Express) — covers anything not in the local DB
3. **Not found** — graceful error if both sources miss

Fuzzy matching handles typos, punctuation (`!!`, `:`, `-`), and alternate spellings — `"Haikyu!!"`, `"haikyu"`, and `"Haikyuu"` all resolve to the same entry. The anime poster and title are clickable to open the detail modal.

### Genre Mixer

Select a primary and secondary genre from two independent panels. Results are sorted by score, paginated, and cached client-side. Ten "legendary combo" presets (Dark Fantasy, Space Horror, Mecha War, and more) run instantly. All cards open the detail modal on click.

### Year-Wise Rankings

Step through any year from 1990 to 2026 with arrow navigation. Each year renders a gold/silver/bronze podium for the top 3, followed by a ranked top 10 list — all with posters, scores, and genres. Podium and list items are clickable to open the detail modal. For 2025–2026, currently airing anime are included live.

---

## Why AniMatch?

| Feature | AniMatch | MyAnimeList | AniList | Anime-Planet |
|---|:---:|:---:|:---:|:---:|
| Runs with zero sign-up | ✅ | ❌ | ❌ | ❌ |
| Mood-based natural language search | ✅ | ❌ | ❌ | ❌ |
| Dedicated filler episode breakdown | ✅ | ❌ | ❌ | ❌ |
| Interactive anime detail modal + trailer | ✅ | ❌ | ❌ | ❌ |
| Two-genre intersection mixer | ✅ | ❌ Single genre only | ❌ Single genre only | ❌ Single genre only |
| Year-wise podium rankings | ✅ | ⚠️ Buried in filters | ⚠️ Buried in filters | ❌ |
| Client-side 30-min response cache | ✅ | ❌ | ❌ | ❌ |
| Dual API provider (AniList + Jikan) | ✅ | ❌ | ❌ | ❌ |
| Free & open source | ✅ | ❌ Proprietary | ❌ Proprietary | ❌ Proprietary |

---

## Tech Stack

| | Purpose |
|---|---|
| HTML5 | Page structure, 4 standalone routes |
| CSS3 | Modular stylesheets, custom properties, responsive breakpoints, modal & skeleton animations |
| JavaScript ES6 | Fetch-based API calls, DOM rendering, no framework |
| Node.js + Express | Secure Groq API proxy |
| **AniList GraphQL** | Primary anime data source — scores, posters, trailers, synopses, studios, genres |
| **Jikan API v4** | Secondary anime data source (automatic fallback when unavailable) |
| **Groq compound-mini / compound** | AI filler lookup fallback (server-side only, auto model fallback) |
| **sessionStorage Cache** | 30-minute client-side TTL cache for instant repeated queries |
| Python | One-time filler data scraper (`scraper.py`) |
| Vercel | Static frontend hosting |
| Render | Backend hosting |

---

## Project Structure

```
animatch/
├── index.html
├── filler.html
├── yearwise.html
├── genres.html
│
├── css/
│   ├── style.css        → entry point
│   ├── base.css, nav.css, home.css
│   ├── filler.css, yearwise.css, genres.css
│   ├── modal.css        → anime detail modal + skeleton shimmer animations
│   └── mobile.css
│
├── js/
│   ├── api-fallback.js  → dual-provider engine (AniList primary, Jikan fallback, 30-min cache)
│   ├── modal.js         → openAnimeModal() / closeAnimeModal() — shared across all pages
│   ├── app.js           → mood search, Anime of the Day, skeleton cards
│   ├── filler.js        → local DB → AI backend fallback, fuzzy matching
│   ├── yearwise.js      → year rankings, podium + list with modal support
│   ├── genres.js        → genre mixer, legendary presets
│   └── easter-egg.js    → Konami code
│
├── data/
│   └── fillers.json     → pre-scraped filler dataset (26 series)
│
├── backend/
│   ├── server.js        → Express app, CORS allowlist, global rate limit
│   ├── routes/
│   │   └── filler.js    → /api/filler-check, model fallback, sanitization, Groq proxy
│   ├── .env             → GROQ_API_KEY, PORT (never commit this)
│   ├── .env.example
│   └── package.json
│
├── assets/
├── scraper.py
└── README.md
```

---

## Quick Start

### Frontend

```bash
git clone https://github.com/aruu28249-boop/animatch.git
cd animatch
```

Open `index.html` in your browser, or:

```bash
npx serve .
```

No `npm install`, no `.env`, no API key needed for the frontend. Anime search, genre mixing, and year rankings all work without the backend — powered by AniList GraphQL.

### Backend

Required only for AI filler lookups on anime not in `data/fillers.json`.

```bash
cd backend
npm install
```

Create `.env` (see `.env.example`):

```
GROQ_API_KEY=your_groq_api_key_here
PORT=5000
```

```bash
npm run dev    # development
npm start      # production
```

> Get a free Groq API key at [console.groq.com](https://console.groq.com)

---

## How the API Layer Works

All anime data is fetched via `js/api-fallback.js` — a self-contained dual-provider engine:

```
Request (mood / search / genre / year)
       │
       ├─ 1. Check sessionStorage cache (30-min TTL) ──► instant return if HIT
       │
       ├─ 2. Try Jikan API v4 (fast, MAL-backed)
       │        └─ 504 / timeout → silently skip
       │
       └─ 3. Fall back to AniList GraphQL
                └─ Normalise response to Jikan schema
                └─ Save to cache → return to caller
```

Every result is normalised to the same object shape — all page scripts consume identical data regardless of which provider responded.

---

## Security

| Layer | What it does |
|---|---|
| **CORS allowlist** | Only `animatch-hazel.vercel.app` and `localhost/*` dev origins permitted. All others get 403. |
| **Global rate limit** | 60 requests per IP per 15 minutes across all routes. |
| **Route rate limit** | 10 requests per IP per minute on `/api/filler-check`. |
| **Input sanitization** | Strips all chars outside `[a-zA-Z0-9 \-:.''()!?]`, hard cap at 100 chars. |
| **Input validation** | Rejects empty, too-short, or symbol-only inputs with a 400 before hitting Groq. |

`GROQ_API_KEY` is server-side only. `.env` is gitignored.

---

## Deploy

### Frontend — Vercel

Push to GitHub and import the repo on [vercel.com](https://vercel.com). No build command, no env vars. Every `git push` auto-redeploys.

### Backend — Render

1. New Web Service → connect repo → set Root Directory to `backend`
2. Build Command: `npm install` · Start Command: `npm start`
3. Add env var: `GROQ_API_KEY`
4. The `PROD_BACKEND` URL in `js/filler.js` is already pointed at your Render URL

---

## Roadmap

### Shipped ✅

- [x] Mood-based search with keyword-to-genre mapping
- [x] Daily deterministic Anime of the Day (clickable → detail modal)
- [x] Filler Checker — local DB + AI backend fallback (Groq compound-mini → compound)
- [x] Genre Mixer with two-genre intersection and 10 legendary combo presets
- [x] Year-Wise Rankings (1990–2026), live-airing support
- [x] **Anime Detail Modal** — trailer, synopsis, studio, score across all 4 pages
- [x] **Dual-provider API engine** — AniList primary, Jikan fallback, silent auto-switch
- [x] **Client-side 30-minute cache** — instant repeated queries via sessionStorage
- [x] **Skeleton shimmer loaders** — animated placeholders during all data fetches
- [x] **Fuzzy anime matching** — handles typos, punctuation, alternate spellings
- [x] Groq model fallback chain (compound-mini → compound)
- [x] Secure Express backend — CORS, rate limiting, sanitization & validation
- [x] Full mobile responsiveness across all 4 pages
- [x] Konami code easter egg

### Future

- [ ] AI-assisted recommendation engine (similar to X, you might like Y)
- [ ] Hidden gems discovery mode (under-rated, high score, low popularity)
- [ ] Voice-based vibe search
- [ ] Watchlist / bookmark with localStorage persistence

---

## License

MIT — see [LICENSE](LICENSE).

---

## Acknowledgements

- [AniList GraphQL API](https://anilist.gitbook.io/anilist-apiv2-docs/) — primary anime data, trailers, studios, synopses
- [Jikan API v4](https://jikan.moe) — unofficial MyAnimeList REST API (secondary source)
- [animefillerlist.com](https://www.animefillerlist.com/) — filler episode data source
- [Groq](https://groq.com) / compound-mini — AI filler lookup fallback
- Fonts: Bebas Neue, Rajdhani, Space Mono via Google Fonts
- Hosted on [Vercel](https://vercel.com) + [Render](https://render.com)

---

<div align="center">

**If this saved you 40 minutes of scrolling, drop a ⭐ — it helps people find the project.**

</div>
