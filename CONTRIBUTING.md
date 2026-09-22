# Contributing to AniMatch

First off, thank you for considering contributing to **AniMatch**! 🎉

Below is a quick guide to getting your development environment up and running.

---

## Project Architecture Overview

AniMatch follows a **vanilla-first architecture**:
- **Frontend**: Pure HTML5, CSS3, and ES6 JavaScript — no frameworks (React/Vue/Svelte) or bundlers (Vite/Webpack) required.
- **API Layer**: `js/core/api.js` provides a unified `AniAPI` singleton with silent failover (AniList GraphQL + Jikan API v4) and client-side caching.
- **Backend**: Lightweight Node.js/Express app in `backend/` proxying Groq AI calls securely.

---

## Folder Structure

```
animatch/
├── index.html, filler.html, genres.html, yearwise.html
├── css/
│   ├── base/        # Global tokens & navigation bar
│   ├── pages/       # Page-specific stylesheets
│   └── components/  # Modal & mobile responsive overlays
├── js/
│   ├── core/        # Shared API engine (api.js) & modal logic (modal.js)
│   ├── pages/       # Page logic (app.js, filler.js, genres.js, yearwise.js)
│   └── utils/       # Utility handlers (easter-egg.js)
├── data/            # Local pre-scraped filler dataset (fillers.json)
├── backend/         # Express server & Groq AI filler route
├── scripts/         # Dev scripts (scraper.py)
└── assets/          # Logo & screenshots
```

---

## Local Development Setup

### 1. Clone the repository
```bash
git clone https://github.com/aruu28249-boop/animatch.git
cd animatch
```

### 2. Run the Frontend
You can open `index.html` directly in any browser, or use a local static server:

```bash
npx serve .
```

### 3. Run the Backend (Optional)
Required only if testing AI filler lookups for anime not present in `data/fillers.json`:

```bash
cd backend
npm install
```

Create a `.env` file in `backend/`:
```env
GROQ_API_KEY=your_groq_api_key_here
PORT=5000
```

Start the server:
```bash
npm run dev
```

---

## Contribution Guidelines

1. **Keep it Vanilla**: Avoid introducing external JS frameworks or heavy build dependencies for frontend code.
2. **Preserve API Contracts**: All methods on `AniAPI` in `js/core/api.js` return normalized Jikan-compatible objects.
3. **Test Local & AI Fallbacks**: Ensure filler lookup changes work for both pre-scraped titles in `data/fillers.json` and AI-queried titles.
4. **Style Conventions**: Maintain dark cyberpunk styling, custom scrollbars, and Bebas Neue / Rajdhani / Space Mono font combinations.

---

## Submitting Pull Requests

1. Fork the repo and create your feature branch: `git checkout -b feature/awesome-feature`
2. Commit your changes with a clear message: `git commit -m "Add awesome feature"`
3. Push to the branch: `git push origin feature/awesome-feature`
4. Open a Pull Request on GitHub.
