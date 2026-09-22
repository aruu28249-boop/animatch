// ── CONFIG ──
const PROD_BACKEND  = 'https://animatch-backend-645v.onrender.com';
const LOCAL_BACKEND = 'http://localhost:5000';

// ── LOAD FILLER DATA (fallback) ──
let fillerDB = {};

async function loadFillerDB() {
  try {
    const res = await fetch('data/fillers.json');
    fillerDB  = await res.json();
    console.log('✅ Filler DB loaded:', Object.keys(fillerDB).length, 'anime');
    buildTicker();
  } catch (err) {
    console.error('Failed to load filler DB:', err);
  }
}

// ── BUILD TICKER FROM REAL DATA ──
function buildTicker() {
  const ticker = document.getElementById('filler-ticker');
  if (!ticker) return;

  const items = Object.values(fillerDB)
    .filter(a => a.fillerPct > 0)
    .sort((a, b) => b.fillerPct - a.fillerPct);

  let html = '';
  items.forEach(anime => {
    const emoji = anime.fillerPct >= 40 ? '💀' : anime.fillerPct >= 20 ? '⚠️' : '✅';
    html += `<span>● ${anime.title} has ${anime.fillerPct}% filler ${emoji}</span>`;
  });
  html += html;
  ticker.innerHTML = html;
}

// ── QUICK SEARCH ──
function quickSearch(name) {
  document.getElementById('filler-input').value = name;
  checkFiller();
}

// ── MAIN FUNCTION ──
async function checkFiller() {
  const raw = document.getElementById('filler-input').value.trim();
  if (!raw) return;

  document.getElementById('filler-results').style.display = 'block';
  showLoading(raw);

  // ── STEP 1: Try local fillers.json first (instant) ──
  const cleanRaw = raw.replace(/[^a-zA-Z0-9\s]/g, '').trim().toLowerCase();
  const slug = cleanRaw.replace(/\s+/g, '-');
  const rawLower = raw.toLowerCase();
  let matchData = null;

  if (fillerDB[slug]) {
    matchData = normalizeLocal(fillerDB[slug]);
  } else {
    for (const [key, data] of Object.entries(fillerDB)) {
      const dataTitleClean = (data.title || '').replace(/[^a-zA-Z0-9\s]/g, '').trim().toLowerCase();
      if (
        key === slug ||
        key.includes(slug) ||
        (slug.length >= 3 && slug.includes(key)) ||
        data.title.toLowerCase().includes(rawLower) ||
        rawLower.includes(data.title.toLowerCase()) ||
        dataTitleClean.includes(cleanRaw) ||
        cleanRaw.includes(dataTitleClean)
      ) {
        matchData = normalizeLocal(data);
        break;
      }
    }
  }

  if (matchData) {
    showFillerResults(matchData);
    fetchAnimePoster(matchData.title);
    return;
  }

  // ── STEP 2: Local not found — try AI backend ──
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
        showFillerResults(aiData);
        fetchAnimePoster(aiData.title);
        return;
      }
    } catch (err) {
      console.warn(`Backend at ${base} failed:`, err);
    }
  }

  // ── STEP 3: Both failed — show not found ──
  showNotFound(raw);
}

// ── NORMALIZE LOCAL JSON FORMAT → common format ──
function normalizeLocal(data) {
  return {
    title:        data.title,
    total:        data.total,
    fillerCount:  data.fillerCount,
    canonCount:   data.total - data.fillerCount,
    fillerPct:    data.fillerPct,
    fillerRanges: data.fillerEps ? groupRanges(data.fillerEps).map(r => 'EP ' + r) : [],
    mixedRanges:  data.mixedEps  ? groupRanges(data.mixedEps).map(r => 'EP ' + r)  : [],
    advice:       null,
    isLocal:      true,
    rawFillerEps: data.fillerEps,
    rawMixedEps:  data.mixedEps,
  };
}

// ── NORMALIZE AI RESPONSE FORMAT → common format ──
function normalizeAI(data) {
  return {
    title:        data.title,
    total:        data.totalEpisodes,
    fillerCount:  data.fillerEpisodes,
    canonCount:   data.canonEpisodes,
    fillerPct:    data.fillerPercent,
    fillerRanges: data.fillerRanges || [],
    mixedRanges:  data.mixedRanges  || [],
    advice:       data.advice,
    isLocal:      false,
    rawFillerEps: null,
    rawMixedEps:  null,
  };
}

// ── SHOW LOADING STATE ──
function showLoading(name) {
  document.getElementById('filler-title').textContent  = name.toUpperCase();
  document.getElementById('filler-meta').textContent   = 'Checking AI database...';
  document.getElementById('stat-total').textContent    = '...';
  document.getElementById('stat-filler').textContent   = '...';
  document.getElementById('stat-canon').textContent    = '...';
  document.getElementById('stat-percent').textContent  = '...';
  document.getElementById('filler-eps-wrap').innerHTML = `
    <p style="font-family:Space Mono,monospace;font-size:12px;color:#00f5d4;padding:16px 0;animation:blink 1s infinite;">
      // Asking AI for filler data...
    </p>`;
  document.getElementById('canon-advice').textContent  = '';
  document.getElementById('filler-poster').src         = '';
}

// ── SHOW NOT FOUND ──
function showNotFound(raw) {
  document.getElementById('filler-title').textContent  = raw.toUpperCase();
  document.getElementById('filler-meta').textContent   = 'Not found';
  document.getElementById('stat-total').textContent    = '--';
  document.getElementById('stat-filler').textContent   = '--';
  document.getElementById('stat-canon').textContent    = '--';
  document.getElementById('stat-percent').textContent  = '--%';
  document.getElementById('filler-eps-wrap').innerHTML = `
    <p style="font-family:Space Mono,monospace;font-size:12px;color:#ff003c;padding:16px 0;">
      // "${raw}" not found in local DB or AI database.<br><br>
      Try checking the spelling or use the official anime title.
    </p>`;
  document.getElementById('canon-advice').textContent  = '';
}

// ── SHOW RESULTS ──
function showFillerResults(data) {
  document.getElementById('filler-title').textContent = data.title.toUpperCase();
  document.getElementById('filler-meta').textContent  = `${data.total} episodes total`;
  document.getElementById('stat-total').textContent   = data.total;
  document.getElementById('stat-filler').textContent  = data.fillerCount;
  document.getElementById('stat-canon').textContent   = data.canonCount;
  document.getElementById('stat-percent').textContent = data.fillerPct + '%';

  const wrap = document.getElementById('filler-eps-wrap');
  wrap.innerHTML = '';

  if (data.fillerCount === 0) {
    wrap.innerHTML = '<p style="font-family:Space Mono,monospace;font-size:12px;color:#00f5d4;padding:16px 0;">✓ No fillers! Every episode is canon 🔥</p>';
  } else {
    // filler ranges
    if (data.isLocal && data.rawFillerEps) {
      // local data: group raw episode numbers
      groupRanges(data.rawFillerEps).forEach(r => {
        const chip     = document.createElement('span');
        chip.className = r.includes('–') ? 'ep-range' : 'ep-chip';
        chip.textContent = 'EP ' + r;
        wrap.appendChild(chip);
      });
    } else {
      // AI data: already formatted ranges
      data.fillerRanges.forEach(r => {
        const chip       = document.createElement('span');
        chip.className   = 'ep-range';
        chip.textContent = r;
        wrap.appendChild(chip);
      });
    }

    // mixed episodes
    const mixedSource = data.isLocal && data.rawMixedEps
      ? groupRanges(data.rawMixedEps).map(r => 'EP ' + r)
      : data.mixedRanges;

    if (mixedSource && mixedSource.length > 0) {
      const mixedTitle         = document.createElement('p');
      mixedTitle.style.cssText = 'font-family:Space Mono,monospace;font-size:10px;color:#ffd60a;margin:12px 0 8px;letter-spacing:1px;width:100%;';
      mixedTitle.textContent   = '// MIXED CANON/FILLER:';
      wrap.appendChild(mixedTitle);

      mixedSource.forEach(r => {
        const chip         = document.createElement('span');
        chip.className     = 'ep-chip';
        chip.style.cssText = 'background:#1a1400;color:#ffd60a;border-color:#2a2000;';
        chip.textContent   = r;
        wrap.appendChild(chip);
      });
    }
  }

  // advice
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
    adviceEl.textContent = `💀 ${data.fillerPct}% filler — brutal. Skip everything marked or just read the manga.`;
  }
}

// ── GROUP CONSECUTIVE EPS INTO RANGES ──
function groupRanges(eps) {
  if (!eps || !eps.length) return [];
  const sorted = [...eps].sort((a, b) => a - b);
  const ranges = [];
  let start = sorted[0], end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}–${end}`);
      start = sorted[i];
      end   = sorted[i];
    }
  }
  ranges.push(start === end ? `${start}` : `${start}–${end}`);
  return ranges;
}

// ── FETCH POSTER & DETAILS (AniAPI) ──
let currentFillerAnime = null;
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

// ── ENTER KEY ──
document.getElementById('filler-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') checkFiller();
});

// ── INIT ──
loadFillerDB();