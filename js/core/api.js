/**
 * AniMatch — Core API Engine (js/core/api.js)
 * Dual-provider engine: Jikan API v4 primary with automatic AniList GraphQL failover,
 * normalized schema, safe sessionStorage caching, and backend AI integration.
 */

const AniAPI = (function () {
  const JIKAN_BASE = 'https://api.jikan.moe/v4';
  const ANILIST_URL = 'https://graphql.anilist.co';
  const PROD_BACKEND = 'https://animatch-backend-645v.onrender.com';
  const LOCAL_BACKEND = 'http://localhost:5000';
  const FETCH_TIMEOUT_MS = 3800;

  // Jikan Genre ID -> AniList classification (genre vs tag)
  const genreClassification = {
    1:  { type: 'genre', value: 'Action' },
    2:  { type: 'genre', value: 'Adventure' },
    4:  { type: 'genre', value: 'Comedy' },
    7:  { type: 'genre', value: 'Mystery' },
    8:  { type: 'genre', value: 'Drama' },
    10: { type: 'genre', value: 'Fantasy' },
    14: { type: 'genre', value: 'Horror' },
    17: { type: 'tag',   value: 'Martial Arts' },
    18: { type: 'genre', value: 'Mecha' },
    19: { type: 'genre', value: 'Music' },
    22: { type: 'genre', value: 'Romance' },
    23: { type: 'tag',   value: 'School' },
    24: { type: 'genre', value: 'Sci-Fi' },
    30: { type: 'genre', value: 'Sports' },
    36: { type: 'genre', value: 'Slice of Life' },
    37: { type: 'genre', value: 'Supernatural' },
    38: { type: 'tag',   value: 'Military' },
    40: { type: 'genre', value: 'Psychological' },
    41: { type: 'genre', value: 'Thriller' },
    46: { type: 'score', value: 82 }, // Award Winning equivalent high-score filter
    62: { type: 'tag',   value: 'Isekai' },
  };

  async function fetchWithTimeout(url, options = {}, timeoutMs = FETCH_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      return response;
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  function stripHtml(html) {
    return String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>?/gm, '')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&amp;/g, '&')
      .trim();
  }

  function normalizeAniList(media) {
    if (!media) return null;
    const title = media.title?.english || media.title?.romaji || media.title?.userPreferred || 'Unknown Title';
    const score = media.averageScore ? parseFloat((media.averageScore / 10).toFixed(1)) : null;
    const poster = media.coverImage?.extraLarge || media.coverImage?.large || media.coverImage?.medium || '';
    const year = media.seasonYear || media.startDate?.year || null;

    const synopsis = stripHtml(media.description) || 'No synopsis available.';
    const trailerUrl = media.trailer?.site === 'youtube' && media.trailer?.id
      ? `https://www.youtube-nocookie.com/embed/${media.trailer.id}`
      : null;

    const studio = media.studios?.nodes?.[0]?.name || null;
    const genres = (media.genres || []).map(g => ({ name: g }));

    const recs = (media.recommendations?.nodes || [])
      .map(n => n?.mediaRecommendation)
      .filter(Boolean)
      .map(rec => ({
        mal_id: rec.id,
        anilist_id: rec.id,
        title: rec.title?.english || rec.title?.romaji || 'Unknown',
        score: rec.averageScore ? parseFloat((rec.averageScore / 10).toFixed(1)) : null,
        episodes: rec.episodes || null,
        images: {
          jpg: {
            image_url: rec.coverImage?.large || rec.coverImage?.medium || '',
            large_image_url: rec.coverImage?.extraLarge || rec.coverImage?.large || '',
          }
        },
        url: rec.siteUrl || `https://anilist.co/anime/${rec.id}`,
        _provider: 'anilist',
      }));

    return {
      mal_id: media.idMal || media.id,
      anilist_id: media.id,
      _provider: 'anilist',
      title,
      title_english: media.title?.english || title,
      title_japanese: media.title?.native || media.title?.romaji || '',
      url: media.siteUrl || `https://anilist.co/anime/${media.id}`,
      score,
      episodes: media.episodes || null,
      duration: media.duration ? `${media.duration} min` : null,
      type: media.format || 'TV',
      status: formatAniListStatus(media.status),
      season: media.season || null,
      source: media.source || null,
      popularity: media.popularity || null,
      synopsis,
      trailer_url: trailerUrl,
      studio,
      banner_image: media.bannerImage || null,
      images: {
        jpg: {
          image_url: poster,
          large_image_url: poster,
          small_image_url: poster,
        }
      },
      genres,
      aired: {
        prop: {
          from: { year }
        }
      },
      _recommendations: recs,
    };
  }

  function formatAniListStatus(status) {
    const map = {
      FINISHED: 'Finished Airing',
      RELEASING: 'Currently Airing',
      NOT_YET_RELEASED: 'Not Yet Aired',
      CANCELLED: 'Cancelled',
      HIATUS: 'On Hiatus',
    };
    return map[status] || status || 'Finished';
  }

  function normalizeJikan(anime) {
    if (!anime) return null;
    const trailerUrl = anime.trailer?.embed_url ||
      (anime.trailer?.youtube_id ? `https://www.youtube-nocookie.com/embed/${anime.trailer.youtube_id}` : null);

    return {
      ...anime,
      _provider: 'jikan',
      synopsis: anime.synopsis || 'No synopsis available.',
      trailer_url: trailerUrl,
      status: anime.status || 'Finished Airing',
      studio: anime.studios?.[0]?.name || anime.studio || null,
      banner_image: anime.banner_image || null,
      duration: anime.duration || null,
      season: anime.season ? anime.season.toUpperCase() : null,
      source: anime.source || null,
      popularity: anime.popularity || null,
    };
  }

  async function queryAniList(variables, includeRecs = false) {
    const recsFragment = includeRecs
      ? `recommendations(perPage: 6, sort: RATING_DESC) {
           nodes {
             mediaRecommendation {
               id
               title { english romaji }
               coverImage { extraLarge large medium }
               averageScore
               episodes
               siteUrl
             }
           }
         }`
      : '';

    const query = `
      query (
        $id: Int,
        $idMal: Int,
        $search: String,
        $genreIn: [String],
        $tagIn: [String],
        $seasonYear: Int,
        $season: MediaSeason,
        $format: MediaFormat,
        $status: MediaStatus,
        $sort: [MediaSort],
        $averageScoreGreater: Int,
        $popularityLesser: Int,
        $page: Int,
        $perPage: Int
      ) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { total hasNextPage }
          media(
            id: $id,
            idMal: $idMal,
            search: $search,
            genre_in: $genreIn,
            tag_in: $tagIn,
            seasonYear: $seasonYear,
            season: $season,
            format: $format,
            status: $status,
            sort: $sort,
            averageScore_greater: $averageScoreGreater,
            popularity_lesser: $popularityLesser,
            isAdult: false,
            type: ANIME
          ) {
            id
            idMal
            title { english romaji native userPreferred }
            coverImage { extraLarge large medium }
            bannerImage
            averageScore
            episodes
            duration
            genres
            season
            seasonYear
            startDate { year }
            format
            status
            source
            popularity
            description
            trailer { id site }
            studios(isMain: true) { nodes { name } }
            siteUrl
            ${recsFragment}
          }
        }
      }
    `;

    const vars = {
      sort: ['SCORE_DESC'],
      page: 1,
      perPage: 10,
      ...variables,
    };

    const res = await fetchWithTimeout(ANILIST_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({ query, variables: vars }),
    }, 6500);

    if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
    const json = await res.json();
    const list = json.data?.Page?.media || [];
    const hasNext = json.data?.Page?.pageInfo?.hasNextPage || false;
    const total = json.data?.Page?.pageInfo?.total || list.length;

    return {
      data: list.map(normalizeAniList).filter(Boolean),
      pagination: {
        has_next_page: hasNext,
        items: { total },
      },
      source: 'anilist',
    };
  }

  function buildAniListFiltersFromGenreIds(genreIds) {
    const ids = Array.isArray(genreIds) ? genreIds : [genreIds];
    const genreIn = [];
    const tagIn = [];
    let averageScoreGreater;

    ids.forEach(id => {
      const entry = genreClassification[Number(id)];
      if (!entry) return;
      if (entry.type === 'genre' && !genreIn.includes(entry.value)) genreIn.push(entry.value);
      if (entry.type === 'tag' && !tagIn.includes(entry.value)) tagIn.push(entry.value);
      if (entry.type === 'score') averageScoreGreater = entry.value;
    });

    const out = {};
    if (genreIn.length) out.genreIn = genreIn;
    if (tagIn.length) out.tagIn = tagIn;
    if (averageScoreGreater) out.averageScoreGreater = averageScoreGreater;
    return out;
  }

  // Cache storage
  const memCache = new Map();
  const CACHE_TTL_MS = 30 * 60 * 1000;
  const PREFIX = 'animatch_';

  function getFromCache(key) {
    if (memCache.has(key)) {
      const memEntry = memCache.get(key);
      if (Date.now() - memEntry.ts < CACHE_TTL_MS) {
        return memEntry.data;
      }
      memCache.delete(key);
    }
    try {
      if (typeof sessionStorage === 'undefined') return null;
      const item = sessionStorage.getItem(PREFIX + key);
      if (item) {
        const parsed = JSON.parse(item);
        if (Date.now() - parsed.ts < CACHE_TTL_MS) {
          memCache.set(key, parsed);
          return parsed.data;
        }
        sessionStorage.removeItem(PREFIX + key);
      }
    } catch (e) {}
    return null;
  }

  function saveToCache(key, data) {
    if (!data) return;
    const record = { ts: Date.now(), data };
    memCache.set(key, record);
    try {
      if (typeof sessionStorage === 'undefined') return;
      sessionStorage.setItem(PREFIX + key, JSON.stringify(record));
    } catch (e) {
      // Evict oldest animatch_ entries on quota exceeded and retry once
      try {
        const keys = [];
        for (let i = 0; i < sessionStorage.length; i++) {
          const k = sessionStorage.key(i);
          if (k && k.startsWith(PREFIX)) keys.push(k);
        }
        keys.slice(0, Math.max(1, Math.ceil(keys.length / 2))).forEach(k => sessionStorage.removeItem(k));
        sessionStorage.setItem(PREFIX + key, JSON.stringify(record));
      } catch (inner) {}
    }
  }

  function getBackendEndpoints() {
    const isLocalHost = typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    return isLocalHost ? [LOCAL_BACKEND, PROD_BACKEND] : [PROD_BACKEND];
  }

  return {
    normalizeAniList,
    normalizeJikan,
    buildAniListFiltersFromGenreIds,
    getFromCache,
    saveToCache,

    /**
     * 1. Mood / Genre Search
     */
    async fetchMood(genreIds, limit = 10) {
      const ids = Array.isArray(genreIds) ? genreIds : [genreIds];
      const cacheKey = `mood_${ids.join('_')}_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      const jikanUrl = `${JIKAN_BASE}/anime?genres=${ids.join(',')}&order_by=score&sort=desc&limit=${limit}&sfw=true`;

      let result = null;
      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            result = { data: json.data.map(normalizeJikan), source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetchMood failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        const filters = buildAniListFiltersFromGenreIds(ids);
        result = await queryAniList({ ...filters, perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 2. Free Text Title Search
     */
    async fetchSearch(queryText, limit = 10) {
      const clean = String(queryText || '').trim();
      if (!clean) return { data: [], source: 'empty' };

      const cacheKey = `search_${clean.toLowerCase()}_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      const jikanUrl = `${JIKAN_BASE}/anime?q=${encodeURIComponent(clean)}&limit=${limit}&order_by=score&sort=desc&sfw=true`;

      let result = null;
      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            result = { data: json.data.map(normalizeJikan), source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetchSearch failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        result = await queryAniList({ search: clean, sort: ['SEARCH_MATCH', 'SCORE_DESC'], perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 3. Genre Mixer (2 Genres + Sort & Format options)
     */
    async fetchGenreMix(g1Id, g2Id, page = 1, limit = 20, options = {}) {
      const sort = options.sort || 'score'; // score | popularity | start_date
      const format = options.format || 'ALL'; // ALL | TV | MOVIE
      const cacheKey = `genmix_${g1Id}_${g2Id}_p${page}_l${limit}_${sort}_${format}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      const jikanOrderMap = {
        score: 'score',
        popularity: 'members',
        start_date: 'start_date',
      };
      const jikanTypeParam = format === 'ALL' ? '' : `&type=${format.toLowerCase()}`;
      const jikanUrl = `${JIKAN_BASE}/anime?genres=${g1Id},${g2Id}&order_by=${jikanOrderMap[sort] || 'score'}&sort=desc&limit=${limit}&page=${page}&sfw=true${jikanTypeParam}`;

      let result = null;
      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && Array.isArray(json.data)) {
            result = {
              data: json.data.map(normalizeJikan),
              pagination: json.pagination || { has_next_page: false, items: { total: json.data.length } },
              source: 'jikan',
            };
          }
        }
      } catch (e) {
        console.warn('Jikan fetchGenreMix failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        const aniSortMap = {
          score: ['SCORE_DESC'],
          popularity: ['POPULARITY_DESC'],
          start_date: ['START_DATE_DESC'],
        };
        const filters = buildAniListFiltersFromGenreIds([g1Id, g2Id]);
        const vars = {
          ...filters,
          sort: aniSortMap[sort] || ['SCORE_DESC'],
          page,
          perPage: limit,
        };
        if (format !== 'ALL') vars.format = format;
        result = await queryAniList(vars);
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 4. Year-Wise Rankings (supports format & season)
     */
    async fetchYear(year, limit = 10, options = {}) {
      const format = options.format || 'TV'; // TV | MOVIE | ALL
      const season = options.season || 'ALL'; // ALL | WINTER | SPRING | SUMMER | FALL
      const cacheKey = `year_${year}_${limit}_${format}_${season}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      let startDate = `${year}-01-01`;
      let endDate = year >= new Date().getFullYear()
        ? new Date().toISOString().split('T')[0]
        : `${year}-12-31`;

      if (season !== 'ALL') {
        const seasonDates = {
          WINTER: [`${year}-01-01`, `${year}-03-31`],
          SPRING: [`${year}-04-01`, `${year}-06-30`],
          SUMMER: [`${year}-07-01`, `${year}-09-30`],
          FALL:   [`${year}-10-01`, `${year}-12-31`],
        };
        if (seasonDates[season]) {
          [startDate, endDate] = seasonDates[season];
        }
      }

      const typeParam = format === 'ALL' ? '' : `&type=${format.toLowerCase()}`;
      const jikanUrl = `${JIKAN_BASE}/anime?start_date=${startDate}&end_date=${endDate}&order_by=score&sort=desc&limit=${limit}&min_score=4&sfw=true${typeParam}`;

      let result = null;
      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            result = { data: json.data.map(normalizeJikan), source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetchYear failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        const vars = { seasonYear: Number(year), perPage: limit, sort: ['SCORE_DESC'] };
        if (format !== 'ALL') vars.format = format;
        if (season !== 'ALL') vars.season = season;
        result = await queryAniList(vars);
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 5. Top Anime (used for Anime of the Day & Trending)
     */
    async fetchTopAnime(limit = 25) {
      const cacheKey = `top_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      let result = null;
      try {
        const res = await fetchWithTimeout(`${JIKAN_BASE}/top/anime?limit=${limit}&sfw=true`);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            result = { data: json.data.map(normalizeJikan), source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetchTopAnime failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        result = await queryAniList({ sort: ['SCORE_DESC', 'POPULARITY_DESC'], perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 6. Currently Airing Anime
     */
    async fetchAiringAnime(limit = 10) {
      const cacheKey = `airing_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      let result = null;
      try {
        const res = await fetchWithTimeout(`${JIKAN_BASE}/seasons/now?limit=${limit}&sfw=true`);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            result = { data: json.data.map(normalizeJikan), source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetchAiringAnime failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        result = await queryAniList({ status: 'RELEASING', sort: ['POPULARITY_DESC'], perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 7. Hidden Gems (High Score, Under-Watched)
     */
    async fetchHiddenGems(limit = 10) {
      const cacheKey = `hiddengems_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      let result = null;
      try {
        // AniList supports direct popularity_lesser + averageScore_greater for true hidden gems
        const aniRes = await queryAniList({
          averageScoreGreater: 78,
          popularityLesser: 75000,
          sort: ['SCORE_DESC'],
          perPage: limit,
        });
        if (aniRes.data && aniRes.data.length > 0) {
          result = aniRes;
        }
      } catch (e) {
        console.warn('AniList Hidden Gems failed, trying Jikan:', e.message || e);
      }

      if (!result) {
        try {
          const res = await fetchWithTimeout(`${JIKAN_BASE}/anime?min_score=7.8&order_by=score&sort=desc&page=4&limit=${limit}&sfw=true`);
          if (res.ok) {
            const json = await res.json();
            if (json.data && json.data.length > 0) {
              result = { data: json.data.map(normalizeJikan), source: 'jikan' };
            }
          }
        } catch (err) {
          console.error('Hidden Gems fetch failed:', err);
        }
      }

      if (result) saveToCache(cacheKey, result);
      return result || { data: [], source: 'none' };
    },

    /**
     * 8. Random Anime Roulette
     */
    async fetchRandomAnime() {
      const randomPage = Math.floor(Math.random() * 8) + 1;
      try {
        const res = await queryAniList({
          averageScoreGreater: 72,
          sort: ['POPULARITY_DESC'],
          page: randomPage,
          perPage: 10,
        });
        if (res.data && res.data.length > 0) {
          const pick = res.data[Math.floor(Math.random() * res.data.length)];
          return pick;
        }
      } catch (e) {}

      const top = await this.fetchTopAnime(25);
      const list = top.data || [];
      return list[Math.floor(Math.random() * list.length)] || null;
    },

    /**
     * 9. Similar Anime Recommendations for Modal
     */
    async fetchRecommendations(anime) {
      if (!anime) return [];
      const cacheKey = `recs_${anime.anilist_id || anime.mal_id || anime.title}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      if (Array.isArray(anime._recommendations) && anime._recommendations.length > 0) {
        saveToCache(cacheKey, anime._recommendations);
        return anime._recommendations;
      }

      // Try AniList detail recommendations by idMal or id or title
      try {
        const vars = anime.anilist_id
          ? { id: anime.anilist_id, perPage: 1 }
          : anime.mal_id && anime._provider === 'jikan'
            ? { idMal: anime.mal_id, perPage: 1 }
            : { search: anime.title, perPage: 1 };

        const aniRes = await queryAniList(vars, true);
        const first = aniRes.data?.[0];
        if (first && first._recommendations?.length > 0) {
          saveToCache(cacheKey, first._recommendations);
          return first._recommendations;
        }
      } catch (e) {}

      // Fallback: Jikan recommendations
      if (anime.mal_id) {
        try {
          const res = await fetchWithTimeout(`${JIKAN_BASE}/anime/${anime.mal_id}/recommendations`);
          if (res.ok) {
            const json = await res.json();
            const items = (json.data || []).slice(0, 6).map(r => ({
              mal_id: r.entry?.mal_id,
              title: r.entry?.title,
              images: r.entry?.images,
              url: r.entry?.url,
              _provider: 'jikan',
            })).filter(x => x.title);
            if (items.length > 0) {
              saveToCache(cacheKey, items);
              return items;
            }
          }
        } catch (e) {}
      }

      return [];
    },

    /**
     * 10. Optional Backend AI helper (short timeout so UI stays snappy)
     */
    async fetchBackend(path) {
      for (const base of getBackendEndpoints()) {
        try {
          const res = await fetchWithTimeout(`${base}${path}`, {}, 8000);
          if (!res.ok) continue;
          const json = await res.json();
          if (json && json.data) return json;
        } catch (e) {}
      }
      return null;
    },

    /**
     * 11. Poster Fetcher
     */
    async fetchPoster(title) {
      const res = await this.fetchSearch(title, 1);
      return res.data?.[0]?.images?.jpg?.image_url || '';
    },
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AniAPI;
}
