/**
 * AniMatch — API Fallback Engine (api-fallback.js)
 * Tries Jikan API v4 first. If Jikan fails, times out, or returns 504 BadResponseException,
 * automatically falls back to AniList GraphQL API and normalizes the data to match Jikan's schema.
 */

const AniAPI = (function () {
  const JIKAN_BASE = 'https://api.jikan.moe/v4';
  const ANILIST_URL = 'https://graphql.anilist.co';
  const FETCH_TIMEOUT_MS = 3500; // 3.5s timeout for Jikan before fallback

  // Genre map from Jikan ID -> AniList Genre Name / Tag
  const genreIdToName = {
    1: 'Action',
    2: 'Adventure',
    4: 'Comedy',
    7: 'Mystery',
    8: 'Drama',
    10: 'Fantasy',
    14: 'Horror',
    17: 'Mahou Shoujo',
    18: 'Mecha',
    22: 'Romance',
    23: 'School',
    24: 'Sci-Fi',
    30: 'Sports',
    36: 'Slice of Life',
    37: 'Supernatural',
    38: 'Military',
    40: 'Psychological',
    41: 'Thriller',
    46: 'Award Winning',
    62: 'Isekai'
  };

  /**
   * Helper: fetch with timeout
   */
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

  /**
   * Normalize AniList GraphQL Media object to match Jikan v4 anime object
   */
  function normalizeAniList(media) {
    if (!media) return null;
    const title = media.title?.english || media.title?.romaji || media.title?.userPreferred || 'Unknown Title';
    const score = media.averageScore ? (media.averageScore / 10).toFixed(1) : null;
    const poster = media.coverImage?.extraLarge || media.coverImage?.large || media.coverImage?.medium || '';
    const year = media.seasonYear || (media.startDate?.year) || null;

    // Clean synopsis
    const rawDesc = media.description || 'No synopsis available.';
    const synopsis = rawDesc.replace(/<[^>]*>?/gm, '').trim();

    // Trailer URL
    const trailerUrl = media.trailer?.site === 'youtube' && media.trailer?.id
      ? `https://www.youtube-nocookie.com/embed/${media.trailer.id}`
      : null;

    const studio = media.studios?.nodes?.[0]?.name || null;
    const genres = (media.genres || []).map(g => ({ name: g }));

    return {
      mal_id: media.id,
      title: title,
      title_english: media.title?.english || title,
      title_japanese: media.title?.romaji || '',
      url: media.siteUrl || `https://anilist.co/anime/${media.id}`,
      score: score ? parseFloat(score) : null,
      episodes: media.episodes || null,
      type: media.format || 'TV',
      status: media.status || 'Finished',
      synopsis: synopsis,
      trailer_url: trailerUrl,
      studio: studio,
      banner_image: media.bannerImage || null,
      images: {
        jpg: {
          image_url: poster,
          large_image_url: poster,
          small_image_url: poster
        }
      },
      genres: genres,
      aired: {
        prop: {
          from: {
            year: year
          }
        }
      }
    };
  }

  /**
   * Helper to normalize Jikan anime object
   */
  function normalizeJikan(anime) {
    if (!anime) return null;
    const trailerUrl = anime.trailer?.embed_url ||
      (anime.trailer?.youtube_id ? `https://www.youtube-nocookie.com/embed/${anime.trailer.youtube_id}` : null);
    
    return {
      ...anime,
      synopsis: anime.synopsis || 'No synopsis available.',
      trailer_url: trailerUrl,
      status: anime.status || 'Finished',
      studio: anime.studios?.[0]?.name || null,
      banner_image: null
    };
  }

  /**
   * AniList GraphQL Query Executor
   */
  async function queryAniList(variables) {
    const query = `
      query ($search: String, $genre: String, $genreIn: [String], $seasonYear: Int, $page: Int, $perPage: Int) {
        Page(page: $page, perPage: $perPage) {
          pageInfo { total hasNextPage }
          media(search: $search, genre: $genre, genre_in: $genreIn, seasonYear: $seasonYear, type: ANIME, sort: SCORE_DESC) {
            id
            title { english romaji userPreferred }
            coverImage { extraLarge large medium }
            bannerImage
            averageScore
            episodes
            genres
            seasonYear
            startDate { year }
            format
            status
            description
            trailer { id site }
            studios(isMain: true) { nodes { name } }
            siteUrl
          }
        }
      }
    `;

    const res = await fetch(ANILIST_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ query, variables })
    });

    if (!res.ok) throw new Error(`AniList HTTP ${res.status}`);
    const json = await res.json();
    const list = json.data?.Page?.media || [];
    const hasNext = json.data?.Page?.pageInfo?.hasNextPage || false;
    const total = json.data?.Page?.pageInfo?.total || list.length;

    return {
      data: list.map(normalizeAniList).filter(Boolean),
      pagination: {
        has_next_page: hasNext,
        items: { total: total }
      },
      source: 'anilist'
    };
  }

  // Cache storage
  const memCache = new Map();
  const CACHE_TTL_MS = 30 * 60 * 1000;

  function getFromCache(key) {
    if (memCache.has(key)) return memCache.get(key);
    try {
      const item = sessionStorage.getItem('animatch_' + key);
      if (item) {
        const parsed = JSON.parse(item);
        if (Date.now() - parsed.ts < CACHE_TTL_MS) {
          memCache.set(key, parsed.data);
          return parsed.data;
        }
      }
    } catch (e) {}
    return null;
  }

  function saveToCache(key, data) {
    if (!data) return;
    memCache.set(key, data);
    try {
      sessionStorage.setItem('animatch_' + key, JSON.stringify({ ts: Date.now(), data }));
    } catch (e) {}
  }

  return {
    /**
     * 1. Mood / Genre Search
     */
    async fetchMood(genreIds, limit = 5) {
      const cacheKey = `mood_${Array.isArray(genreIds) ? genreIds.join('_') : genreIds}_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      const genreParam = Array.isArray(genreIds) ? genreIds.join(',') : genreIds;
      const jikanUrl = `${JIKAN_BASE}/anime?genres=${genreParam}&order_by=score&sort=desc&limit=${limit}&sfw=true`;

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
        console.warn('Jikan fetch Mood failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        const mainGenreId = Array.isArray(genreIds) ? genreIds[0] : genreIds;
        const genreName = genreIdToName[mainGenreId] || 'Action';
        result = await queryAniList({ genre: genreName, perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 2. Free Text Title Search
     */
    async fetchSearch(queryText, limit = 5) {
      const cacheKey = `search_${queryText.toLowerCase().trim()}_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      const jikanUrl = `${JIKAN_BASE}/anime?q=${encodeURIComponent(queryText)}&limit=${limit}&order_by=score&sort=desc`;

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
        console.warn('Jikan fetch Search failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        result = await queryAniList({ search: queryText, perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 3. Genre Mixer (2 Genres)
     */
    async fetchGenreMix(g1Id, g2Id, page = 1, limit = 20) {
      const cacheKey = `genmix_${g1Id}_${g2Id}_p${page}_l${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      const jikanUrl = `${JIKAN_BASE}/anime?genres=${g1Id},${g2Id}&order_by=score&sort=desc&limit=${limit}&page=${page}&sfw=true`;

      let result = null;
      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && Array.isArray(json.data)) {
            result = {
              data: json.data.map(normalizeJikan),
              pagination: json.pagination || { has_next_page: false, items: { total: json.data.length } },
              source: 'jikan'
            };
          }
        }
      } catch (e) {
        console.warn('Jikan fetch GenreMix failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        const g1Name = genreIdToName[g1Id];
        const g2Name = genreIdToName[g2Id];
        const genreIn = [g1Name, g2Name].filter(Boolean);
        result = await queryAniList({ genreIn: genreIn.length > 0 ? genreIn : undefined, page, perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 4. Year-Wise Rankings
     */
    async fetchYear(year, limit = 10) {
      const cacheKey = `year_${year}_${limit}`;
      const cached = getFromCache(cacheKey);
      if (cached) return cached;

      const endDate = year >= 2025 ? new Date().toISOString().split('T')[0] : `${year}-12-31`;
      const jikanUrl = `${JIKAN_BASE}/anime?start_date=${year}-01-01&end_date=${endDate}&order_by=score&sort=desc&limit=${limit}&type=tv&min_score=4`;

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
        console.warn('Jikan fetch Year failed, falling back to AniList:', e.message || e);
      }

      if (!result) {
        result = await queryAniList({ seasonYear: year, perPage: limit });
      }

      saveToCache(cacheKey, result);
      return result;
    },

    /**
     * 5. Poster Fetcher
     */
    async fetchPoster(title) {
      const jikanUrl = `${JIKAN_BASE}/anime?q=${encodeURIComponent(title)}&limit=1`;

      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            return json.data[0].images?.jpg?.image_url || '';
          }
        }
      } catch (e) {
        console.warn('Jikan poster fetch failed, falling back to AniList:', e.message || e);
      }

      // AniList Fallback
      try {
        const result = await queryAniList({ search: title, perPage: 1 });
        if (result.data && result.data.length > 0) {
          return result.data[0].images.jpg.image_url;
        }
      } catch (err) {
        console.error('AniList poster fetch failed:', err);
      }

      return '';
    }
  };
})();
