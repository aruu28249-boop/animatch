# Changelog

All notable changes to the **AniMatch** project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
