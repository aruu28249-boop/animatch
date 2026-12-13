/**
 * AniMatch — Persistent User Store (js/core/store.js)
 * Manages Watchlist, Episode Progress, Search History, and Preferences in localStorage.
 */

const AniStore = (function () {
  const STORAGE_KEY = 'animatch_user_store_v1';
  const VALID_STATUSES = ['watching', 'plan', 'completed', 'dropped'];

  let memoryFallback = {
    watchlist: {},
    history: [],
    prefs: { titleLang: 'en' },
  };

  const listeners = new Set();

  function load() {
    try {
      if (typeof localStorage === 'undefined') return memoryFallback;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { watchlist: {}, history: [], prefs: { titleLang: 'en' } };
      const parsed = JSON.parse(raw);
      return {
        watchlist: parsed.watchlist && typeof parsed.watchlist === 'object' ? parsed.watchlist : {},
        history: Array.isArray(parsed.history) ? parsed.history : [],
        prefs: parsed.prefs && typeof parsed.prefs === 'object' ? parsed.prefs : { titleLang: 'en' },
      };
    } catch {
      return memoryFallback;
    }
  }

  function save(state) {
    memoryFallback = state;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {}
    listeners.forEach(fn => {
      try { fn(state); } catch {}
    });
  }

  function getAnimeKey(anime) {
    if (!anime) return null;
    if (typeof anime === 'string' || typeof anime === 'number') return String(anime);
    const id = anime.anilist_id || anime.mal_id;
    if (id) return `${anime._provider || 'id'}_${id}`;
    return `title_${String(anime.title || '').toLowerCase().trim()}`;
  }

  function upsertWatchlist(anime, status = 'plan') {
    if (!anime || !VALID_STATUSES.includes(status)) return null;
    const state = load();
    const key = getAnimeKey(anime);
    if (!key) return null;

    const existing = state.watchlist[key];
    const totalEps = anime.episodes || existing?.episodes || null;
    const progress = status === 'completed' && totalEps
      ? totalEps
      : (existing?.progress || 0);

    const entry = {
      key,
      mal_id: anime.mal_id || existing?.mal_id || null,
      anilist_id: anime.anilist_id || existing?.anilist_id || null,
      _provider: anime._provider || existing?._provider || 'anilist',
      title: anime.title_english || anime.title || existing?.title || 'Unknown',
      title_japanese: anime.title_japanese || existing?.title_japanese || '',
      poster: anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || existing?.poster || '',
      score: anime.score ?? existing?.score ?? null,
      episodes: totalEps,
      type: anime.type || existing?.type || 'TV',
      url: anime.url || existing?.url || '',
      synopsis: anime.synopsis || existing?.synopsis || '',
      genres: anime.genres || existing?.genres || [],
      studio: anime.studio || existing?.studio || null,
      trailer_url: anime.trailer_url || existing?.trailer_url || null,
      aired: anime.aired || existing?.aired || null,
      status,
      progress,
      userScore: existing?.userScore || null,
      updatedAt: Date.now(),
    };

    state.watchlist[key] = entry;
    save(state);
    return entry;
  }

  function removeFromWatchlist(animeOrKey) {
    const state = load();
    const key = typeof animeOrKey === 'string' && state.watchlist[animeOrKey]
      ? animeOrKey
      : getAnimeKey(animeOrKey);
    if (!key || !state.watchlist[key]) return false;
    delete state.watchlist[key];
    save(state);
    return true;
  }

  function getEntry(animeOrKey) {
    const state = load();
    if (typeof animeOrKey === 'string' && state.watchlist[animeOrKey]) {
      return state.watchlist[animeOrKey];
    }
    const key = getAnimeKey(animeOrKey);
    return key ? (state.watchlist[key] || null) : null;
  }

  function setProgress(animeOrKey, deltaOrExact, isExact = false) {
    const state = load();
    const key = typeof animeOrKey === 'string' && state.watchlist[animeOrKey]
      ? animeOrKey
      : getAnimeKey(animeOrKey);
    const entry = key ? state.watchlist[key] : null;
    if (!entry) return null;

    let next = isExact ? Number(deltaOrExact) : (entry.progress || 0) + Number(deltaOrExact);
    if (!Number.isFinite(next) || next < 0) next = 0;
    if (entry.episodes && next > entry.episodes) next = entry.episodes;

    entry.progress = next;
    if (entry.episodes && next === entry.episodes) {
      entry.status = 'completed';
    } else if (next > 0 && entry.status === 'plan') {
      entry.status = 'watching';
    }
    entry.updatedAt = Date.now();
    save(state);
    return entry;
  }

  function listWatchlist(filterStatus = 'all') {
    const state = load();
    const items = Object.values(state.watchlist);
    items.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    if (filterStatus === 'all') return items;
    return items.filter(i => i.status === filterStatus);
  }

  function getStats() {
    const items = listWatchlist('all');
    const counts = { total: items.length, watching: 0, plan: 0, completed: 0, dropped: 0, episodesWatched: 0 };
    items.forEach(item => {
      if (counts[item.status] !== undefined) counts[item.status]++;
      counts.episodesWatched += item.progress || 0;
    });
    return counts;
  }

  function addSearchHistory(term) {
    const clean = String(term || '').trim();
    if (!clean) return;
    const state = load();
    state.history = [clean, ...state.history.filter(h => h.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
    save(state);
  }

  function getSearchHistory() {
    return load().history;
  }

  function clearWatchlist() {
    const state = load();
    state.watchlist = {};
    save(state);
  }

  function exportJSON() {
    return JSON.stringify(load(), null, 2);
  }

  function importJSON(jsonString) {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.watchlist !== 'object') {
      throw new Error('Invalid AniMatch backup format');
    }
    const current = load();
    const merged = {
      watchlist: { ...current.watchlist, ...parsed.watchlist },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 8) : current.history,
      prefs: parsed.prefs || current.prefs,
    };
    save(merged);
    return Object.keys(merged.watchlist).length;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  return {
    VALID_STATUSES,
    getAnimeKey,
    upsertWatchlist,
    removeFromWatchlist,
    getEntry,
    setProgress,
    listWatchlist,
    getStats,
    addSearchHistory,
    getSearchHistory,
    clearWatchlist,
    exportJSON,
    importJSON,
    subscribe,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AniStore;
}
