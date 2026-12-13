/**
 * AniMatch — Home Page Logic (js/pages/app.js)
 */

// ── MOOD TO GENRE MAPPING (12 Moods) ──
const moodMap = {
  hype:      { genres: [1],     label: 'HYPE MODE' },
  mindgames: { genres: [40],    label: 'MIND GAMES' },
  dark:      { genres: [14],    label: 'DARK MODE' },
  romantic:  { genres: [22],    label: 'ROMANTIC' },
  happy:     { genres: [4],     label: 'HAPPY VIBES' },
  chill:     { genres: [36],    label: 'CHILL MODE' },
  motivated: { genres: [30],    label: 'MOTIVATED' },
  sad:       { genres: [8],     label: 'SAD HOURS' },
  scifi:     { genres: [24],    label: 'SCI-FI / CYBER' },
  isekai:    { genres: [62],    label: 'ISEKAI WORLDS' },
  mystery:   { genres: [7],     label: 'MYSTERY FILES' },
  music:     { genres: [19],    label: 'MUSIC VIBES' },
};

// Rich keyword-to-mood scoring map
const keywordMap = {
  dark: 'dark', gore: 'dark', horror: 'dark', grim: 'dark', bleak: 'dark', blood: 'dark', vampire: 'dark',
  psychological: 'mindgames', thriller: 'mindgames', mind: 'mindgames', games: 'mindgames', smart: 'mindgames', genius: 'mindgames', betrayal: 'mindgames', manipulation: 'mindgames',
  action: 'hype', fight: 'hype', hype: 'hype', battle: 'hype', shonen: 'hype', tournament: 'hype', badass: 'hype', op: 'hype',
  romance: 'romantic', romantic: 'romantic', love: 'romantic', crush: 'romantic', wholesome: 'romantic', date: 'romantic',
  sad: 'sad', cry: 'sad', emotional: 'sad', tears: 'sad', grief: 'sad', tragedy: 'sad', heartbreak: 'sad',
  happy: 'happy', funny: 'happy', comedy: 'happy', laugh: 'happy', hilarious: 'happy', parody: 'happy',
  chill: 'chill', slice: 'chill', cozy: 'chill', relaxing: 'chill', calm: 'chill', comfy: 'chill', healing: 'chill',
  motivat: 'motivated', sport: 'motivated', grind: 'motivated', underdog: 'motivated', training: 'motivated', gym: 'motivated',
  scifi: 'scifi', 'sci-fi': 'scifi', cyberpunk: 'scifi', space: 'scifi', future: 'scifi', robot: 'scifi', mecha: 'scifi',
  isekai: 'isekai', fantasy: 'isekai', magic: 'isekai', reincarnat: 'isekai', dungeon: 'isekai',
  mystery: 'mystery', detective: 'mystery', crime: 'mystery', murder: 'mystery', puzzle: 'mystery',
  music: 'music', band: 'music', idol: 'music', rock: 'music', jazz: 'music', concert: 'music',
};

function detectMoodFromInput(rawInput) {
  const input = String(rawInput || '').toLowerCase().trim();
  if (!input) return null;
  const scores = {};
  for (const [keyword, mood] of Object.entries(keywordMap)) {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Match exact word for short tokens (e.g. "op", "sad"), prefix at word start for longer stems
    const re = keyword.length <= 3
      ? new RegExp(`\\b${escaped}\\b`, 'i')
      : new RegExp(`\\b${escaped}`, 'i');
    if (re.test(input)) {
      scores[mood] = (scores[mood] || 0) + 1;
    }
  }
  let bestMood = null;
  let bestScore = 0;
  for (const [mood, score] of Object.entries(scores)) {
    if (score > bestScore) {
      bestScore = score;
      bestMood = mood;
    }
  }
  return bestMood;
}

// ── ANIME OF THE DAY (Dual-Provider via AniAPI) ──
async function loadAnimeOfTheDay() {
  try {
    const res = await AniAPI.fetchTopAnime(25);
    const list = res.data || [];
    if (list.length === 0) return;

    const index = new Date().getDate() % list.length;
    const anime = list[index];

    const img = document.getElementById('aotd-img');
    img.src = anime.images?.jpg?.image_url || 'assets/favicon.svg';
    img.alt = anime.title;
    document.getElementById('aotd-score').textContent = anime.score ?? '--';
    document.getElementById('aotd-name').textContent = anime.title_english || anime.title;

    const tagsEl = document.getElementById('aotd-tags');
    tagsEl.innerHTML = '';
    (anime.genres || []).slice(0, 3).forEach(g => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = g.name;
      tagsEl.appendChild(span);
    });

    const aotdCard = document.getElementById('aotd');
    if (aotdCard) {
      aotdCard.style.cursor = 'pointer';
      aotdCard.title = 'Click for details & trailer';
      aotdCard.onclick = (e) => {
        if (e.target.closest('#aotd-save-btn')) return;
        openAnimeModal(anime);
      };
    }

    const saveBtn = document.getElementById('aotd-save-btn');
    if (saveBtn && typeof AniStore !== 'undefined') {
      const syncBtn = () => {
        const saved = Boolean(AniStore.getEntry(anime));
        saveBtn.textContent = saved ? '★ SAVED' : '+ WATCHLIST';
        saveBtn.classList.toggle('saved', saved);
      };
      syncBtn();
      saveBtn.onclick = (e) => {
        e.stopPropagation();
        if (AniStore.getEntry(anime)) {
          AniStore.removeFromWatchlist(anime);
          AniUI.showToast('Removed from Watchlist');
        } else {
          AniStore.upsertWatchlist(anime, 'plan');
          AniUI.showToast(`Saved "${anime.title}" to Watchlist`, 'success');
        }
        syncBtn();
      };
      AniStore.subscribe(syncBtn);
    }
  } catch (err) {
    console.error('AOTD error:', err);
  }
}

// ── LIVE TICKER ──
async function loadLiveTicker() {
  const ticker = document.getElementById('home-ticker');
  if (!ticker) return;
  try {
    const res = await AniAPI.fetchAiringAnime(10);
    const list = res.data || [];
    if (list.length === 0) return;

    ticker.innerHTML = '';
    const doubled = [...list, ...list];
    doubled.forEach(a => {
      const span = document.createElement('span');
      const scoreText = a.score ? `★ ${a.score}` : 'AIRING';
      span.textContent = `● ${a.title_english || a.title} — ${scoreText}`;
      ticker.appendChild(span);
    });
  } catch (e) {}
}

// ── DISCOVERY MODES ──
function setActiveModePill(id) {
  document.querySelectorAll('.mode-pill').forEach(p => p.classList.remove('active'));
  const el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function clearMoodButtons() {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
}

function hideVibeBanner() {
  const b = document.getElementById('ai-vibe-banner');
  if (b) {
    b.style.display = 'none';
    b.textContent = '';
  }
}

function setProviderBadge(source) {
  const badge = document.getElementById('provider-badge');
  if (!badge) return;
  badge.textContent = source ? `SRC: ${source.toUpperCase()}` : '';
}

async function loadDiscoveryMode(mode) {
  clearMoodButtons();
  hideVibeBanner();
  renderSkeletonCards('results-grid', 10);

  try {
    if (mode === 'trending') {
      setActiveModePill('mode-trending');
      document.getElementById('active-mood-label').textContent = 'TRENDING TOP PICKS';
      const res = await AniAPI.fetchTopAnime(10);
      setProviderBadge(res.source);
      renderCards(res.data);
    } else if (mode === 'gems') {
      setActiveModePill('mode-gems');
      document.getElementById('active-mood-label').textContent = 'HIDDEN GEMS (HIGH SCORE · LOW HYPE)';
      const res = await AniAPI.fetchHiddenGems(10);
      setProviderBadge(res.source);
      renderCards(res.data);
    } else if (mode === 'airing') {
      setActiveModePill('mode-airing');
      document.getElementById('active-mood-label').textContent = 'CURRENTLY AIRING';
      const res = await AniAPI.fetchAiringAnime(10);
      setProviderBadge(res.source);
      renderCards(res.data);
    }
  } catch (err) {
    document.getElementById('results-grid').innerHTML = '<div class="loading">// FAILED TO LOAD. TRY AGAIN.</div>';
    console.error(err);
  }
}

async function spinRoulette() {
  const btn = document.getElementById('mode-roulette');
  if (btn) btn.textContent = '🎲 ROLLING...';
  try {
    const pick = await AniAPI.fetchRandomAnime();
    if (pick) {
      AniUI.showToast(`Roulette landed on "${pick.title_english || pick.title}"`, 'success');
      openAnimeModal(pick);
    } else {
      AniUI.showToast('Could not roll a random anime right now', 'error');
    }
  } finally {
    if (btn) btn.textContent = '🎲 Roulette';
  }
}

// ── SELECT MOOD ──
function selectMood(btn) {
  setActiveModePill('');
  clearMoodButtons();
  btn.classList.add('active');
  hideVibeBanner();

  const mood = btn.dataset.mood;
  fetchByMood(mood);
}

// ── FETCH BY MOOD ──
async function fetchByMood(mood) {
  const cfg = moodMap[mood];
  if (!cfg) return;
  document.getElementById('active-mood-label').textContent = cfg.label;
  renderSkeletonCards('results-grid', 10);

  try {
    const result = await AniAPI.fetchMood(cfg.genres, 10);
    setProviderBadge(result.source);
    renderCards(result.data);
  } catch (err) {
    document.getElementById('results-grid').innerHTML = '<div class="loading">// FAILED TO LOAD. TRY AGAIN.</div>';
    console.error(err);
  }
}

// ── SEARCH HISTORY CHIPS ──
function renderSearchHistory() {
  const wrap = document.getElementById('search-history');
  if (!wrap || typeof AniStore === 'undefined') return;
  const items = AniStore.getSearchHistory();
  wrap.innerHTML = '';
  items.slice(0, 5).forEach(term => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'history-chip';
    chip.textContent = term;
    chip.onclick = () => {
      document.getElementById('search-input').value = term;
      handleSearch();
    };
    wrap.appendChild(chip);
  });
}

// ── HANDLE SEARCH ──
async function handleSearch() {
  const raw = document.getElementById('search-input').value.trim();
  if (!raw) return;

  if (typeof AniStore !== 'undefined') {
    AniStore.addSearchHistory(raw);
    renderSearchHistory();
  }

  setActiveModePill('');
  hideVibeBanner();

  const matchedMood = detectMoodFromInput(raw);
  const wordCount = raw.split(/\s+/).length;

  // If multi-word vibe description, try AI Vibe Oracle first if available, else local mood/title search
  if (wordCount >= 3 && !matchedMood) {
    document.getElementById('active-mood-label').textContent = 'VIBE ORACLE';
    renderSkeletonCards('results-grid', 10);

    const aiVibe = await AniAPI.fetchBackend(`/api/vibe?q=${encodeURIComponent(raw)}`);
    if (aiVibe?.data?.recommendations?.length) {
      const banner = document.getElementById('ai-vibe-banner');
      banner.textContent = `AI ORACLE // ${aiVibe.data.moodLabel}: ${aiVibe.data.recommendations.map(r => `${r.title} (${r.reason})`).join(' · ')}`;
      banner.style.display = 'block';
      document.getElementById('active-mood-label').textContent = aiVibe.data.moodLabel;

      const resolved = await Promise.all(
        aiVibe.data.recommendations.slice(0, 5).map(r => AniAPI.fetchSearch(r.title, 1).then(x => x.data?.[0]).catch(() => null))
      );
      const valid = resolved.filter(Boolean);
      if (valid.length > 0) {
        setProviderBadge('AI + ANILIST');
        renderCards(valid);
        return;
      }
    }
  }

  if (matchedMood && wordCount <= 4) {
    document.querySelectorAll('.mood-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.mood === matchedMood);
    });
    fetchByMood(matchedMood);
  } else {
    clearMoodButtons();
    fetchByTitle(raw);
  }
}

// ── FETCH BY TITLE ──
async function fetchByTitle(query) {
  document.getElementById('active-mood-label').textContent = `SEARCH: ${query.toUpperCase()}`;
  renderSkeletonCards('results-grid', 10);

  try {
    const result = await AniAPI.fetchSearch(query, 10);
    setProviderBadge(result.source);
    renderCards(result.data);
  } catch (err) {
    document.getElementById('results-grid').innerHTML = '<div class="loading">// SEARCH FAILED.</div>';
    console.error(err);
  }
}

// ── VOICE SEARCH ──
function startVoiceSearch() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    AniUI.showToast('Voice search is not supported in this browser', 'error');
    return;
  }
  const btn = document.getElementById('voice-btn');
  const rec = new SpeechRec();
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 1;

  btn.classList.add('listening');
  rec.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || '';
    if (transcript) {
      document.getElementById('search-input').value = transcript;
      handleSearch();
    }
  };
  rec.onerror = () => {
    btn.classList.remove('listening');
    AniUI.showToast('Could not capture voice input', 'error');
  };
  rec.onend = () => btn.classList.remove('listening');
  rec.start();
}

// ── RENDER CARDS ──
function renderCards(animeList) {
  const grid = document.getElementById('results-grid');
  grid.innerHTML = '';

  if (!animeList || animeList.length === 0) {
    grid.innerHTML = '<div class="loading">// NO RESULTS FOUND.</div>';
    return;
  }

  animeList.forEach((anime, i) => {
    const card = AniUI.createAnimeCard(anime, { rank: i + 1 });
    card.style.animationDelay = `${(i % 10) * 35}ms`;
    grid.appendChild(card);
  });
}

// ── INIT ──
if (typeof document !== 'undefined') {
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') handleSearch();
    });
  }

  renderSearchHistory();
  loadAnimeOfTheDay();
  loadLiveTicker();

  const params = new URLSearchParams(window.location.search);
  const qParam = params.get('q');
  const modeParam = params.get('mode');
  if (qParam) {
    searchInput.value = qParam;
    handleSearch();
  } else if (modeParam === 'gems' || modeParam === 'airing') {
    loadDiscoveryMode(modeParam);
  } else if (modeParam === 'roulette') {
    loadDiscoveryMode('trending');
    spinRoulette();
  } else {
    loadDiscoveryMode('trending');
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { moodMap, keywordMap, detectMoodFromInput };
}
