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
            averageScore
            episodes
            genres
            seasonYear
            startDate { year }
            format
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

  return {
    /**
     * 1. Mood / Genre Search
     */
    async fetchMood(genreIds, limit = 5) {
      const genreParam = Array.isArray(genreIds) ? genreIds.join(',') : genreIds;
      const jikanUrl = `${JIKAN_BASE}/anime?genres=${genreParam}&order_by=score&sort=desc&limit=${limit}&sfw=true`;

      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            return { data: json.data, source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetch Mood failed, falling back to AniList:', e.message || e);
      }

      // AniList Fallback
      const mainGenreId = Array.isArray(genreIds) ? genreIds[0] : genreIds;
      const genreName = genreIdToName[mainGenreId] || 'Action';
      return await queryAniList({ genre: genreName, perPage: limit });
    },

    /**
     * 2. Free Text Title Search
     */
    async fetchSearch(queryText, limit = 5) {
      const jikanUrl = `${JIKAN_BASE}/anime?q=${encodeURIComponent(queryText)}&limit=${limit}&order_by=score&sort=desc`;

      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            return { data: json.data, source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetch Search failed, falling back to AniList:', e.message || e);
      }

      // AniList Fallback
      return await queryAniList({ search: queryText, perPage: limit });
    },

    /**
     * 3. Genre Mixer (2 Genres)
     */
    async fetchGenreMix(g1Id, g2Id, page = 1, limit = 20) {
      const jikanUrl = `${JIKAN_BASE}/anime?genres=${g1Id},${g2Id}&order_by=score&sort=desc&limit=${limit}&page=${page}&sfw=true`;

      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && Array.isArray(json.data)) {
            return {
              data: json.data,
              pagination: json.pagination || { has_next_page: false, items: { total: json.data.length } },
              source: 'jikan'
            };
          }
        }
      } catch (e) {
        console.warn('Jikan fetch GenreMix failed, falling back to AniList:', e.message || e);
      }

      // AniList Fallback
      const g1Name = genreIdToName[g1Id];
      const g2Name = genreIdToName[g2Id];
      const genreIn = [g1Name, g2Name].filter(Boolean);

      return await queryAniList({ genreIn: genreIn.length > 0 ? genreIn : undefined, page, perPage: limit });
    },

    /**
     * 4. Year-Wise Rankings
     */
    async fetchYear(year, limit = 10) {
      const endDate = year >= 2025 ? new Date().toISOString().split('T')[0] : `${year}-12-31`;
      const jikanUrl = `${JIKAN_BASE}/anime?start_date=${year}-01-01&end_date=${endDate}&order_by=score&sort=desc&limit=${limit}&type=tv&min_score=4`;

      try {
        const res = await fetchWithTimeout(jikanUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.data && json.data.length > 0) {
            return { data: json.data, source: 'jikan' };
          }
        }
      } catch (e) {
        console.warn('Jikan fetch Year failed, falling back to AniList:', e.message || e);
      }

      // AniList Fallback
      return await queryAniList({ seasonYear: year, perPage: limit });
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
