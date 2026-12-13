# Changelog

All notable changes to the **AniMatch** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [3.0.0] - 2026-12-13

### Added
- **Global Persistent Watchlist (`js/core/store.js`, `js/core/ui.js`)**: `localStorage`-backed Watchlist (`Watching`, `Plan to Watch`, `Completed`, `Dropped`), episode progress tracker, quick bookmark toggles on cards, slide-over Watchlist Drawer in the navbar, and JSON export/import backup.
- **Global Command Palette (`Ctrl+K` / `/`) & Toast Notifications**: Instant keyboard navigation, quick search, and status feedback across all pages.
- **Discovery Modes on Home (`index.html`, `js/pages/app.js`)**: Auto-loaded Trending Picks, Hidden Gems (`💎`), Currently Airing (`📡`), Random Roulette (`🎲`), Voice Search (`SpeechRecognition`), Search History chips, 12 Moods, and live dynamic airing ticker.
- **Upgraded Detail Modal (`js/core/modal.js`)**: Banner header, duration metadata, inline Watchlist status & episode progress controls, direct Filler Guide link (`filler.html?anime=...`), and interactive "Similar Anime" recommendation strip.
- **Upgraded Filler Checker (`filler.html`, `js/pages/filler.js`)**: Levenshtein + alias fuzzy matching (`aot`, `jjk`, `op`, `fmab`, `hxh`), live autocomplete dropdown, browseable 26-series Local DB directory, visual Canon/Mixed/Filler ratio bar, toggleable Episode Map grid, and "Copy Skip List" button.
- **Upgraded Genre Mixer & Year Rankings (`genres.html`, `yearwise.html`)**: Unified navigation & mobile bottom bar on `genres.html`, Surprise Random Mix, sort (`Score`, `Popularity`, `Newest`) & format filters, shareable URL query params, 1980–2026 range slider + season filter + era badge on `yearwise.html`, and accurate AniList `genre_in` vs `tag_in` classification.
- **Upgraded Backend (`backend/`)**: Modular `createApp()` architecture, TTL/LRU AI response cache (`backend/utils/cache.js`), strict response normalization (`backend/utils/validators.js`), security headers, `/api/health`, `/api/vibe` (Vibe Oracle), and `/api/recommend` endpoints.
- **Automated Test Suite (`tests/`) & Dev Server (`scripts/dev-server.mjs`)**: 14 Node.js unit, API integration, and DOM/E2E tests with CI integration.

### Fixed
- Fixed `myanimetalist.net` external URL typo and `altTitle` display logic in `js/core/modal.js`.
- Fixed mood keyword matching false positives (word-boundary regexes so e.g. `"cowboy bebop"` doesn't match `"op"`).
- Fixed AniList fallback mapping for `Isekai`, `School`, `Military`, `Martial Arts`, and `Suspense`.

---

## [2.1.0] - 2026-09-22

### Added
- Root `.gitignore`, `CHANGELOG.md`, and `CONTRIBUTING.md` documentation.
- `scripts/` directory containing dev tools such as `scraper.py`.
- `assets/screenshots/` subdirectory for clean asset organization.

### Changed
- Reorganized codebase into structured subdirectories:
  - `js/core/` — shared API fallback engine (`api.js`) and modal controller (`modal.js`)
  - `js/pages/` — page-specific logic (`app.js`, `filler.js`, `genres.js`, `yearwise.js`)
  - `js/utils/` — utility scripts (`easter-egg.js`)
  - `css/base/` — global styles (`base.css`, `nav.css`)
  - `css/pages/` — page-specific stylesheets (`home.css`, `filler.css`, etc.)
  - `css/components/` — UI components (`modal.css`, `mobile.css`)
- Renamed `js/api-fallback.js` → `js/core/api.js` for cleaner imports.
- Updated all HTML `<link>` and `<script>` paths to match new directory structure.

---

## [2.0.0] - 2026-09-04

### Added
- **Dual-Provider Engine** (`js/api-fallback.js`): Seamless failover from Jikan API v4 to AniList GraphQL API.
- **Interactive Detail Modal** (`modal.js`, `modal.css`): Highlighting synopses, playable trailers, scores, and studio info across all pages.
- **Client-Side Caching**: 30-minute `sessionStorage` cache for instant repeated lookups (0 ms).
- **Skeleton Shimmer Loaders**: Replaced plain loading text with responsive animated placeholders.
- **Fuzzy Anime Matching**: Enhanced filler title search to handle typos and punctuation (e.g. *"Haikyu!!"*).
- **AI Model Upgrade**: Updated Groq filler proxy backend to use `groq/compound-mini` with automatic model failover.

---

## [1.0.0] - 2026-08-13

### Added
- Initial release of AniMatch with Mood Search, Filler Checker, Genre Mixer, and Year-Wise Rankings.
- Express backend for Groq AI filler lookup.
- Pre-scraped local filler dataset (`fillers.json`).
