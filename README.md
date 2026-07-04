```
                                                                                
  █████╗ ███╗   ██╗██╗███╗   ███╗ █████╗ ████████╗ ██████╗██╗  ██╗
 ██╔══██╗████╗  ██║██║████╗ ████║██╔══██╗╚══██╔══╝██╔════╝██║  ██║
 ███████║██╔██╗ ██║██║██╔████╔██║███████║   ██║   ██║     ███████║
 ██╔══██║██║╚██╗██║██║██║╚██╔╝██║██╔══██║   ██║   ██║     ██╔══██║
 ██║  ██║██║ ╚████║██║██║ ╚═╝ ██║██║  ██║   ██║   ╚██████╗██║  ██║
 ╚═╝  ╚═╝╚═╝  ╚═══╝╚═╝╚═╝     ╚═╝╚═╝  ╚═╝   ╚═╝    ╚═════╝╚═╝  ╚═╝
                                                                                
        PICK A MOOD  ·  MIX A GENRE  ·  SKIP THE FILLER  ·  WATCH SOMETHING
```

> **A dark, chaotic anime discovery engine — mood search, genre mixing, and filler detection, powered by real MyAnimeList data.**

[![Vercel](https://img.shields.io/badge/Deployed-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://animatch-hazel.vercel.app/)
[![HTML5](https://img.shields.io/badge/HTML-5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS-3-1572B6?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Jikan](https://img.shields.io/badge/Jikan%20API-v4-2E51A2?style=flat-square)](https://jikan.moe)
[![License](https://img.shields.io/badge/License-MIT-yellow?style=flat-square&logo=opensourceinitiative&logoColor=white)](LICENSE)

---

## Preview

![AniMatch Home](assets/homepage.png)
*Home — mood selector, Anime of the Day, free-text vibe search, and a scrolling live ticker*

![AniMatch Filler Checker](assets/filler-checker.png)
*Filler Checker — total/canon/filler episode breakdown for any long-running series*

![AniMatch Genre Mixer](assets/genre-mixer.png)
*Genre Mixer — pick two genres, get anime that satisfy both*

---

## What It Does

AniMatch is an anime discovery site built with vanilla HTML, CSS, and JavaScript on the frontend, and a lightweight Node.js/Express backend that securely proxies AI-powered filler lookups via Groq. It exists because finding what to watch is harder than it should be: genre filters don't capture *mood*, long-running shows hide hundreds of filler episodes, and most "recommended for you" engines are a black box.

AniMatch fixes that with four focused tools. Mood-based search maps natural-language vibes ("dark psychological with betrayal") to real anime via the **Jikan API**. The **Filler Checker** first checks a self-scraped local dataset, then falls back to an AI backend (Groq/LLaMA) for any series not in the local DB — the API key never touches the frontend. The **Genre Mixer** finds anime satisfying two genres at once. And **Year-Wise Rankings** let you browse the best of any year from 1990 to 2026, live-airing shows included.

---

## Features

### Mood-Based Search

Type how you feel instead of picking from a genre dropdown — `"sad at 3am"`, `"brain off only fights"`, `"main character energy"`. A keyword-to-mood map translates free text into genre-weighted Jikan queries. The homepage also surfaces a daily **Anime of the Day**, deterministically picked from the current Top 25.

### Filler Checker

Search any long-running series and get a full breakdown: total episodes, canon count, filler count, and filler percentage — plus filler episodes grouped into readable ranges with mixed canon/filler flagged separately. The lookup uses a three-step fallback:

1. **Local DB** (`data/fillers.json`) — instant, no network call
2. **AI backend** (Groq/LLaMA via Express) — covers anything not in the local DB
3. **Not found** — graceful error if both sources miss

### Genre Mixer

Select a primary and secondary genre from two independent panels and the mixer queries Jikan's genre-intersection parameters, ranked by score. Ten "legendary combo" presets (Dark Fantasy, Space Horror, Mecha War, and more) run instantly.

### Year-Wise Rankings

Step through any year from 1990 to 2026 with arrow navigation. Each year renders a gold/silver/bronze podium for the top 3, followed by a full top 10 with posters, scores, and genres. For 2025–2026, currently airing anime are included live.

---

## Why AniMatch?

| Feature | AniMatch | MyAnimeList | AniList | Anime-Planet |
|---|:---:|:---:|:---:|:---:|
| Runs with zero sign-up | ✅ | ❌ | ❌ | ❌ |
| Mood-based natural language search | ✅ | ❌ | ❌ | ❌ |
| Dedicated filler episode breakdown | ✅ | ❌ | ❌ | ❌ |
| Two-genre intersection mixer | ✅ | ❌ Single genre only | ❌ Single genre only | ❌ Single genre only |
| Year-wise podium rankings | ✅ | ⚠️ Buried in filters | ⚠️ Buried in filters | ❌ |
| Free & open source | ✅ | ❌ Proprietary | ❌ Proprietary | ❌ Proprietary |

---

## Tech Stack

| | Purpose |
|---|---|
| HTML5 | Page structure, 4 standalone routes |
| CSS3 | Modular stylesheets, custom properties, responsive breakpoints |
| JavaScript ES6 | Fetch-based API calls, DOM rendering, no framework |
| Node.js + Express | Secure Groq API proxy |
| Jikan API v4 | Live anime data — scores, posters, genres, airing dates |
| Groq / LLaMA 3.1 | AI filler lookup fallback (server-side only) |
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
│   └── mobile.css
│
├── js/
│   ├── app.js           → mood search, AOTD
│   ├── filler.js        → local DB → AI backend fallback
│   ├── yearwise.js
│   ├── genres.js
│   └── easter-egg.js    → Konami code
│
├── data/
│   └── fillers.json     → scraped filler dataset (20 series)
│
├── backend/
│   ├── server.js        → Express app, CORS allowlist, global rate limit
│   ├── routes/
│   │   └── filler.js    → /api/filler-check, sanitization, validation, Groq proxy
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

No `npm install`, no `.env`, no API key needed for the frontend.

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

## Security

| Layer | What it does |
|---|---|
| **CORS allowlist** | Only `animatch-hazel.vercel.app` and local dev origins permitted. All others get 403. |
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
4. Update `BACKEND_URL` in `js/filler.js` to your Render URL

---

## Roadmap

### Shipped

- [x] Mood-based search with keyword-to-genre mapping
- [x] Daily deterministic Anime of the Day
- [x] Filler Checker — local DB + AI backend fallback
- [x] Genre Mixer with two-genre intersection and 10 legendary combo presets
- [x] Year-Wise Rankings (1990–2026), live-airing support
- [x] Secure Express backend — CORS, rate limiting, sanitization & validation
- [x] Full mobile responsiveness across all 4 pages
- [x] Konami code easter egg

### In Progress

- [ ] Improve mood → genre keyword matching accuracy
- [ ] Loading skeletons
- [ ] Client-side Jikan response caching

### Future

- [ ] AI-assisted recommendation engine
- [ ] Trailer integration on hover
- [ ] Hidden gems discovery mode
- [ ] Voice-based search

---

## License

MIT — see [LICENSE](LICENSE).

---

## Acknowledgements

- [Jikan API v4](https://jikan.moe) — unofficial MyAnimeList REST API
- [animefillerlist.com](https://www.animefillerlist.com/) — filler episode data
- [Groq](https://groq.com) / LLaMA 3.1 — AI filler fallback
- Fonts: Bebas Neue, Rajdhani, Space Mono via Google Fonts
- Hosted on [Vercel](https://vercel.com) + [Render](https://render.com)

---

<div align="center">

**If this saved you 40 minutes of scrolling, drop a ⭐ — it helps people find the project.**

</div>