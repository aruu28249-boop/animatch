/**
 * AniMatch — Filler Checker (js/pages/filler.js)
 */

const PROD_BACKEND = 'https://animatch-backend-645v.onrender.com';
const LOCAL_BACKEND = 'http://localhost:5000';

const ALIAS_MAP = {
  op: 'one-piece',
  aot: 'attack-on-titan',
  snk: 'attack-on-titan',
  jjk: 'jujutsu-kaisen',
  hxh: 'hunter-x-hunter-2011',
  fma: 'fullmetal-alchemist',
  fmab: 'fullmetal-alchemist',
  dbz: 'dragon-ball-z',
  dbs: 'dragon-ball-super',
  mha: 'my-hero-academia',
  bnha: 'my-hero-academia',
  sao: 'sword-art-online',
  kny: 'demon-slayer',
  csm: 'chainsaw-man',
  opm: 'one-punch-man',
  boruto: 'boruto-naruto-next-generations',
  shippuden: 'naruto-shippuden',
  naruto: 'naruto',
  bleach: 'bleach',
  haikyu: 'haikyuu',
};

let fillerDB = {};
let currentFillerData = null;
let currentFillerView = 'ranges';
let currentFillerAnime = null;

function cleanText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/filler list/gi, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

function findBestLocalMatch(rawQuery, db) {
  if (!rawQuery || !db) return null;
  const cleaned = cleanText(rawQuery);
  if (!cleaned) return null;
  const slug = cleaned.replace(/\s+/g, '-');

  // 1. Exact slug or alias hit
  if (db[slug]) return db[slug];
  const aliasKey = ALIAS_MAP[slug] || ALIAS_MAP[cleaned.replace(/\s+/g, '')];
  if (aliasKey && db[aliasKey]) return db[aliasKey];

  // 2. Score every entry in local DB
  let bestEntry = null;
  let bestScore = 0;

  for (const [key, entry] of Object.entries(db)) {
    const entryTitle = cleanText(entry.title || key);
    const keyClean = cleanText(key);

    if (entryTitle === cleaned || keyClean === cleaned) {
      return entry;
    }

    let score = 0;
    if (entryTitle.includes(cleaned) || keyClean.includes(cleaned)) {
      score = 0.85 + Math.min(0.1, cleaned.length / Math.max(entryTitle.length, 1) * 0.1);
    } else if (cleaned.length >= 4 && (cleaned.includes(entryTitle) || cleaned.includes(keyClean))) {
      score = 0.8;
    } else {
      const distTitle = levenshtein(cleaned, entryTitle);
      const distKey = levenshtein(cleaned, keyClean);
      const minDist = Math.min(distTitle, distKey);
      const maxLen = Math.max(cleaned.length, Math.min(entryTitle.length, keyClean.length), 1);
      const sim = 1 - minDist / maxLen;
      if (sim > score) score = sim;
    }

    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  return bestScore >= 0.62 ? bestEntry : null;
}

function groupRanges(eps) {
  if (!eps || !eps.length) return [];
  const sorted = [...new Set(eps.map(Number).filter(Number.isFinite))].sort((a, b) => a - b);
  if (!sorted.length) return [];

  const ranges = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}–${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push(start === end ? `${start}` : `${start}–${end}`);
  return ranges;
}

function normalizeLocal(data) {
  const total = Number(data.total) || 0;
  const fillerCount = Number(data.fillerCount) || 0;
  const mixedCount = Array.isArray(data.mixedEps) ? data.mixedEps.length : 0;
  return {
    title: data.title,
    total,
    fillerCount,
    mixedCount,
    canonCount: Math.max(0, total - fillerCount),
    fillerPct: data.fillerPct,
    fillerRanges: data.fillerEps ? groupRanges(data.fillerEps).map(r => 'EP ' + r) : [],
    mixedRanges: data.mixedEps ? groupRanges(data.mixedEps).map(r => 'EP ' + r) : [],
    advice: null,
    isLocal: true,
    rawFillerEps: data.fillerEps || [],
    rawMixedEps: data.mixedEps || [],
  };
}

function normalizeAI(data) {
  return {
    title: data.title,
    total: data.totalEpisodes,
    fillerCount: data.fillerEpisodes,
    mixedCount: 0,
    canonCount: data.canonEpisodes,
    fillerPct: data.fillerPercent,
    fillerRanges: data.fillerRanges || [],
    mixedRanges: data.mixedRanges || [],
    advice: data.advice,
    isLocal: false,
    rawFillerEps: null,
    rawMixedEps: null,
  };
}

// ── LOAD LOCAL DB ──
async function loadFillerDB() {
  try {
    const res = await fetch('data/fillers.json');
    fillerDB = await res.json();
    buildTicker();
    renderDirectory();
    const dirBtn = document.getElementById('toggle-dir-btn');
    if (dirBtn) dirBtn.textContent = `BROWSE ALL (${Object.keys(fillerDB).length})`;

    const params = new URLSearchParams(window.location.search);
    const animeParam = params.get('anime');
    if (animeParam) {
      document.getElementById('filler-input').value = animeParam;
      checkFiller();
    }
  } catch (err) {
    console.error('Failed to load filler DB:', err);
  }
}

function buildTicker() {
  const ticker = document.getElementById('filler-ticker');
  if (!ticker) return;
  const items = Object.values(fillerDB)
    .filter(a => a.fillerPct > 0)
    .sort((a, b) => b.fillerPct - a.fillerPct);

  ticker.innerHTML = '';
  [...items, ...items].forEach(anime => {
    const emoji = anime.fillerPct >= 40 ? '💀' : anime.fillerPct >= 20 ? '⚠️' : '✅';
    const span = document.createElement('span');
    span.textContent = `● ${anime.title} has ${anime.fillerPct}% filler ${emoji}`;
    ticker.appendChild(span);
  });
}

function renderDirectory() {
  const dir = document.getElementById('filler-directory');
  if (!dir) return;
  dir.innerHTML = '';

  Object.entries(fillerDB).forEach(([slug, data]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dir-item';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = data.title.replace(/ Filler List/i, '');

    const pct = document.createElement('span');
    pct.className = `dir-pct ${data.fillerPct >= 35 ? 'high' : data.fillerPct > 0 ? 'mid' : 'low'}`;
    pct.textContent = `${data.fillerPct}%`;

    btn.append(nameSpan, pct);
    btn.onclick = () => {
      dir.style.display = 'none';
      quickSearch(slug);
    };
    dir.appendChild(btn);
  });
}

function toggleDirectory() {
  const dir = document.getElementById('filler-directory');
  if (!dir) return;
  dir.style.display = dir.style.display === 'none' ? 'grid' : 'none';
}

function quickSearch(name) {
  document.getElementById('filler-input').value = name;
  hideAutocomplete();
  checkFiller();
}

function hideAutocomplete() {
  const ac = document.getElementById('filler-autocomplete');
  if (ac) ac.style.display = 'none';
}

function showAutocomplete(query) {
  const ac = document.getElementById('filler-autocomplete');
  if (!ac) return;
  const q = cleanText(query);
  if (q.length < 2) {
    ac.style.display = 'none';
    return;
  }

  const matches = Object.entries(fillerDB)
    .filter(([slug, d]) => cleanText(d.title).includes(q) || slug.includes(q))
    .slice(0, 6);

  if (matches.length === 0) {
    ac.style.display = 'none';
    return;
  }

  ac.innerHTML = '';
  matches.forEach(([slug, d]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'filler-ac-item';
    const name = document.createElement('span');
    name.textContent = d.title.replace(/ Filler List/i, '');
    const pct = document.createElement('span');
    pct.className = 'filler-ac-pct';
    pct.textContent = `${d.total} eps · ${d.fillerPct}% filler`;
    btn.append(name, pct);
    btn.onclick = () => quickSearch(slug);
    ac.appendChild(btn);
  });
  ac.style.display = 'block';
}

async function checkFiller() {
  const raw = document.getElementById('filler-input').value.trim();
  if (!raw) return;
  hideAutocomplete();

  document.getElementById('filler-results').style.display = 'block';
  showLoading(raw);

  // Step 1: Local DB fuzzy/alias match
  const localHit = findBestLocalMatch(raw, fillerDB);
  if (localHit) {
    const normalized = normalizeLocal(localHit);
    showFillerResults(normalized, 'LOCAL DB');
    fetchAnimePoster(normalized.title.replace(/ Filler List/i, ''));
    return;
  }

  // Step 2: AI Backend
  const isLocalHost = typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
  const endpoints = isLocalHost ? [LOCAL_BACKEND, PROD_BACKEND] : [PROD_BACKEND];

  for (const base of endpoints) {
    try {
      const res = await fetch(`${base}/api/filler-check?anime=${encodeURIComponent(raw)}`);
      if (!res.ok) continue;
      const json = await res.json();
      if (json.data) {
        const aiData = normalizeAI(json.data);
        showFillerResults(aiData, json.source === 'cache' ? 'AI CACHE' : 'GROQ AI');
        fetchAnimePoster(aiData.title);
        return;
      }
    } catch (err) {
      console.warn(`Backend at ${base} failed:`, err);
    }
  }

  showNotFound(raw);
}

function showLoading(name) {
  document.getElementById('filler-title').textContent = name.toUpperCase();
  document.getElementById('filler-meta').textContent = 'Checking local DB & AI oracle...';
  document.getElementById('stat-total').textContent = '...';
  document.getElementById('stat-filler').textContent = '...';
  document.getElementById('stat-canon').textContent = '...';
  document.getElementById('stat-percent').textContent = '...';
  document.getElementById('filler-ratio-wrap').style.display = 'none';
  document.getElementById('filler-view-toggle').style.display = 'none';
  document.getElementById('filler-eps-wrap').innerHTML =
    '<p style="font-family:Space Mono,monospace;font-size:12px;color:#00f5d4;padding:16px 0;animation:blink 1s infinite;">// Scanning episode database...</p>';
  document.getElementById('canon-advice').textContent = '';
  document.getElementById('filler-poster').src = 'assets/favicon.svg';
}

function showNotFound(raw) {
  currentFillerData = null;
  document.getElementById('filler-title').textContent = raw.toUpperCase();
  document.getElementById('filler-meta').textContent = 'Not found';
  document.getElementById('stat-total').textContent = '--';
  document.getElementById('stat-filler').textContent = '--';
  document.getElementById('stat-canon').textContent = '--';
  document.getElementById('stat-percent').textContent = '--%';
  document.getElementById('filler-ratio-wrap').style.display = 'none';
  document.getElementById('filler-view-toggle').style.display = 'none';

  const wrap = document.getElementById('filler-eps-wrap');
  wrap.innerHTML = '';
  const p = document.createElement('p');
  p.style.cssText = 'font-family:Space Mono,monospace;font-size:12px;color:#ff003c;padding:16px 0;';
  p.textContent = `// "${raw}" not found in local DB or AI backend. Try checking the spelling or starting the backend server.`;
  wrap.appendChild(p);
  document.getElementById('canon-advice').textContent = '';
}

function setFillerView(view) {
  currentFillerView = view;
  document.getElementById('btn-view-ranges').classList.toggle('active', view === 'ranges');
  document.getElementById('btn-view-grid').classList.toggle('active', view === 'grid');
  if (currentFillerData) renderFillerBreakdown(currentFillerData);
}

function showFillerResults(data, sourceLabel = '') {
  currentFillerData = data;
  currentFillerView = 'ranges';
  document.getElementById('btn-view-ranges').classList.add('active');
  document.getElementById('btn-view-grid').classList.remove('active');

  document.getElementById('filler-title').textContent = data.title.toUpperCase();
  document.getElementById('filler-meta').textContent =
    `${data.total} episodes total${sourceLabel ? ' · SRC: ' + sourceLabel : ''}`;
  document.getElementById('stat-total').textContent = data.total;
  document.getElementById('stat-filler').textContent = data.fillerCount;
  document.getElementById('stat-canon').textContent = data.canonCount;
  document.getElementById('stat-percent').textContent = data.fillerPct + '%';

  // Visual Ratio Bar
  const ratioWrap = document.getElementById('filler-ratio-wrap');
  if (data.total > 0) {
    ratioWrap.style.display = 'block';
    const mixedPct = data.mixedCount ? Math.round((data.mixedCount / data.total) * 100) : 0;
    const fillerPct = Math.min(100, data.fillerPct);
    const canonPct = Math.max(0, 100 - fillerPct - mixedPct);
    document.getElementById('ratio-canon').style.width = `${canonPct}%`;
    document.getElementById('ratio-mixed').style.width = `${mixedPct}%`;
    document.getElementById('ratio-filler').style.width = `${fillerPct}%`;
    document.getElementById('leg-mixed').style.display = mixedPct > 0 ? 'inline' : 'none';
  }

  const toggle = document.getElementById('filler-view-toggle');
  toggle.style.display = data.isLocal && data.total > 0 && data.total <= 1200 ? 'inline-flex' : 'none';

  renderFillerBreakdown(data);

  const adviceEl = document.getElementById('canon-advice');
  if (data.advice) {
    adviceEl.textContent = '💡 ' + data.advice;
  } else if (data.fillerPct === 0) {
    adviceEl.textContent = '💡 Clean watch — no fillers at all. Enjoy every episode!';
  } else if (data.fillerPct < 15) {
    adviceEl.textContent = `💡 Only ${data.fillerPct}% filler — not bad. Skip the marked episodes.`;
  } else if (data.fillerPct < 40) {
    adviceEl.textContent = `💡 ${data.fillerPct}% filler — skip all marked episodes for the best experience.`;
  } else {
    adviceEl.textContent = `💀 ${data.fillerPct}% filler — brutal. Skip everything marked or switch to the manga.`;
  }
}

function renderFillerBreakdown(data) {
  const wrap = document.getElementById('filler-eps-wrap');
  wrap.innerHTML = '';

  if (currentFillerView === 'grid' && data.isLocal && data.total > 0) {
    const fillerSet = new Set(data.rawFillerEps || []);
    const mixedSet = new Set(data.rawMixedEps || []);
    const grid = document.createElement('div');
    grid.className = 'ep-map-grid';
    for (let ep = 1; ep <= data.total; ep++) {
      const cell = document.createElement('div');
      const cls = fillerSet.has(ep) ? 'filler' : mixedSet.has(ep) ? 'mixed' : 'canon';
      cell.className = `ep-cell ${cls}`;
      cell.textContent = ep;
      cell.title = `Episode ${ep}: ${cls.toUpperCase()}`;
      grid.appendChild(cell);
    }
    wrap.appendChild(grid);
    return;
  }

  if (data.fillerCount === 0) {
    const p = document.createElement('p');
    p.style.cssText = 'font-family:Space Mono,monospace;font-size:12px;color:#00f5d4;padding:16px 0;';
    p.textContent = '✓ No fillers! Every episode is canon.';
    wrap.appendChild(p);
    return;
  }

  if (data.isLocal && data.rawFillerEps) {
    groupRanges(data.rawFillerEps).forEach(r => {
      const chip = document.createElement('span');
      chip.className = r.includes('–') ? 'ep-range' : 'ep-chip';
      chip.textContent = 'EP ' + r;
      wrap.appendChild(chip);
    });
  } else {
    data.fillerRanges.forEach(r => {
      const chip = document.createElement('span');
      chip.className = 'ep-range';
      chip.textContent = r;
      wrap.appendChild(chip);
    });
  }

  const mixedSource = data.isLocal && data.rawMixedEps
    ? groupRanges(data.rawMixedEps).map(r => 'EP ' + r)
    : data.mixedRanges;

  if (mixedSource && mixedSource.length > 0) {
    const mixedTitle = document.createElement('p');
    mixedTitle.style.cssText = 'font-family:Space Mono,monospace;font-size:10px;color:#ffd60a;margin:12px 0 8px;letter-spacing:1px;width:100%;';
    mixedTitle.textContent = '// MIXED CANON/FILLER:';
    wrap.appendChild(mixedTitle);

    mixedSource.forEach(r => {
      const chip = document.createElement('span');
      chip.className = 'ep-chip';
      chip.style.cssText = 'background:#1a1400;color:#ffd60a;border-color:#2a2000;';
      chip.textContent = r;
      wrap.appendChild(chip);
    });
  }
}

async function copySkipGuide() {
  if (!currentFillerData) return;
  const d = currentFillerData;
  const summary = [
    `${d.title} — Filler Guide (${d.fillerPct}% filler: ${d.fillerCount}/${d.total} eps)`,
    d.fillerRanges.length ? `Skip Fillers: ${d.fillerRanges.join(', ')}` : 'Skip Fillers: None!',
    d.mixedRanges.length ? `Mixed Canon/Filler: ${d.mixedRanges.join(', ')}` : '',
  ].filter(Boolean).join('\n');

  try {
    await navigator.clipboard.writeText(summary);
    if (typeof AniUI !== 'undefined') AniUI.showToast('Skip guide copied to clipboard!', 'success');
  } catch {
    if (typeof AniUI !== 'undefined') AniUI.showToast('Copy not permitted by browser', 'error');
  }
}

async function fetchAnimePoster(title) {
  try {
    const res = await AniAPI.fetchSearch(title, 1);
    if (res.data && res.data.length > 0) {
      currentFillerAnime = res.data[0];
      const posterUrl = currentFillerAnime.images?.jpg?.image_url;
      const posterEl = document.getElementById('filler-poster');
      if (posterUrl && posterEl) {
        posterEl.src = posterUrl;
        posterEl.style.cursor = 'pointer';
        posterEl.title = 'Click to view details & trailer';
        posterEl.onclick = () => openAnimeModal(currentFillerAnime);
      }
      const titleEl = document.getElementById('filler-title');
      if (titleEl) {
        titleEl.style.cursor = 'pointer';
        titleEl.title = 'Click to view details & trailer';
        titleEl.onclick = () => openAnimeModal(currentFillerAnime);
      }
    }
  } catch (err) {
    console.error('Poster fetch failed:', err);
  }
}

if (typeof document !== 'undefined') {
  const input = document.getElementById('filler-input');
  if (input) {
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') checkFiller();
    });
    input.addEventListener('input', () => showAutocomplete(input.value));
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.filler-search-wrap')) hideAutocomplete();
  });
  loadFillerDB();
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { findBestLocalMatch, groupRanges, normalizeLocal, cleanText, levenshtein, ALIAS_MAP };
}
