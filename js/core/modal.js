/**
 * AniMatch — Anime Detail Modal Component (js/core/modal.js)
 * Full-screen cyberpunk modal with synopsis, trailers, Watchlist controls,
 * filler checker deep-link, and "Similar Anime" recommendations.
 */

(function () {
  let modalCreated = false;
  let currentAnime = null;

  function ensureModalDOM() {
    if (modalCreated || document.getElementById('anime-modal-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'anime-modal-overlay';
    overlay.innerHTML = `
      <div class="anime-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button type="button" class="modal-close-btn" onclick="closeAnimeModal()" aria-label="Close modal">✕</button>
        <div class="modal-banner-strip" id="modal-banner-strip" style="display:none;"></div>
        <div class="modal-content-grid">
          
          <!-- Left Column -->
          <div class="modal-left-col">
            <img id="modal-poster" class="modal-poster" src="" alt="anime poster">
            
            <div class="modal-meta-box">
              <div class="modal-meta-row">
                <span class="modal-meta-label">SCORE:</span>
                <span class="modal-meta-val score" id="modal-score">★ 0.0</span>
              </div>
              <div class="modal-meta-row">
                <span class="modal-meta-label">EPISODES:</span>
                <span class="modal-meta-val" id="modal-episodes">--</span>
              </div>
              <div class="modal-meta-row">
                <span class="modal-meta-label">TYPE:</span>
                <span class="modal-meta-val" id="modal-type">TV</span>
              </div>
              <div class="modal-meta-row">
                <span class="modal-meta-label">STATUS:</span>
                <span class="modal-meta-val teal" id="modal-status">Finished</span>
              </div>
              <div class="modal-meta-row" id="modal-studio-row">
                <span class="modal-meta-label">STUDIO:</span>
                <span class="modal-meta-val" id="modal-studio">--</span>
              </div>
              <div class="modal-meta-row">
                <span class="modal-meta-label">YEAR:</span>
                <span class="modal-meta-val" id="modal-year">--</span>
              </div>
              <div class="modal-meta-row" id="modal-duration-row">
                <span class="modal-meta-label">DURATION:</span>
                <span class="modal-meta-val" id="modal-duration">--</span>
              </div>
            </div>

            <!-- Watchlist Controls -->
            <div class="modal-wl-box" id="modal-wl-box">
              <label class="modal-meta-label" for="modal-wl-select">WATCHLIST</label>
              <select id="modal-wl-select" class="modal-wl-select">
                <option value="">+ Add to Watchlist</option>
                <option value="plan">Plan to Watch</option>
                <option value="watching">Watching</option>
                <option value="completed">Completed</option>
                <option value="dropped">Dropped</option>
              </select>
              <div class="modal-wl-progress" id="modal-wl-progress" style="display:none;">
                <button type="button" id="modal-ep-dec" aria-label="Decrease watched episode">−</button>
                <span id="modal-ep-counter">0 / ? eps</span>
                <button type="button" id="modal-ep-inc" aria-label="Increase watched episode">+</button>
                <button type="button" id="modal-wl-remove" class="modal-wl-remove" title="Remove from Watchlist">✕</button>
              </div>
            </div>

            <a id="modal-filler-link" class="modal-secondary-link" href="filler.html">
              CHECK FILLER GUIDE →
            </a>

            <a id="modal-external-link" class="modal-external-link" href="#" target="_blank" rel="noopener">
              VIEW DETAILS ↗
            </a>
          </div>

          <!-- Right Column -->
          <div class="modal-right-col">
            <div>
              <h2 class="modal-title" id="modal-title">Anime Title</h2>
              <div class="modal-title-orig" id="modal-title-orig"></div>
            </div>

            <div class="modal-genres-wrap" id="modal-genres"></div>

            <!-- Trailer Player (hidden if no trailer) -->
            <div id="modal-trailer-wrap" class="modal-trailer-container" style="display:none;">
              <iframe id="modal-trailer-iframe" src="" allowfullscreen allow="autoplay; encrypted-media"></iframe>
            </div>

            <!-- Synopsis Box -->
            <div>
              <div class="modal-section-heading">// SYNOPSIS</div>
              <div class="modal-synopsis" id="modal-synopsis">Loading synopsis...</div>
            </div>

            <!-- Recommendations Strip -->
            <div id="modal-recs-section" style="display:none;">
              <div class="modal-section-heading">// SIMILAR ANIME</div>
              <div class="modal-recs-grid" id="modal-recs-grid"></div>
            </div>
          </div>

        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeAnimeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('active')) {
        closeAnimeModal();
      }
    });

    // Watchlist bindings
    const select = document.getElementById('modal-wl-select');
    select.addEventListener('change', () => {
      if (!currentAnime || typeof AniStore === 'undefined') return;
      if (!select.value) {
        AniStore.removeFromWatchlist(currentAnime);
        if (typeof AniUI !== 'undefined') AniUI.showToast('Removed from Watchlist');
      } else {
        AniStore.upsertWatchlist(currentAnime, select.value);
        if (typeof AniUI !== 'undefined') AniUI.showToast(`Saved as ${select.options[select.selectedIndex].text}`, 'success');
      }
      syncModalWatchlistUI();
    });

    document.getElementById('modal-ep-dec').addEventListener('click', () => {
      if (!currentAnime || typeof AniStore === 'undefined') return;
      AniStore.setProgress(currentAnime, -1);
      syncModalWatchlistUI();
    });
    document.getElementById('modal-ep-inc').addEventListener('click', () => {
      if (!currentAnime || typeof AniStore === 'undefined') return;
      AniStore.setProgress(currentAnime, 1);
      syncModalWatchlistUI();
    });
    document.getElementById('modal-wl-remove').addEventListener('click', () => {
      if (!currentAnime || typeof AniStore === 'undefined') return;
      AniStore.removeFromWatchlist(currentAnime);
      if (typeof AniUI !== 'undefined') AniUI.showToast('Removed from Watchlist');
      syncModalWatchlistUI();
    });

    modalCreated = true;
  }

  function syncModalWatchlistUI() {
    if (!currentAnime || typeof AniStore === 'undefined') return;
    const entry = AniStore.getEntry(currentAnime);
    const select = document.getElementById('modal-wl-select');
    const progWrap = document.getElementById('modal-wl-progress');
    const counter = document.getElementById('modal-ep-counter');

    if (entry) {
      select.value = entry.status;
      progWrap.style.display = 'flex';
      counter.textContent = `${entry.progress || 0} / ${entry.episodes || '?'} eps`;
    } else {
      select.value = '';
      progWrap.style.display = 'none';
    }
  }

  async function loadSimilarAnime(anime) {
    const sec = document.getElementById('modal-recs-section');
    const grid = document.getElementById('modal-recs-grid');
    if (!sec || !grid || typeof AniAPI === 'undefined') return;

    sec.style.display = 'none';
    grid.innerHTML = '';

    try {
      const recs = await AniAPI.fetchRecommendations(anime);
      if (!recs || recs.length === 0) return;

      recs.slice(0, 6).forEach(rec => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'modal-rec-card';
        card.title = rec.title;

        const img = document.createElement('img');
        img.src = rec.images?.jpg?.image_url || '';
        img.alt = rec.title;
        img.loading = 'lazy';

        const name = document.createElement('span');
        name.textContent = rec.title;

        card.append(img, name);
        card.addEventListener('click', async () => {
          const full = await AniAPI.fetchSearch(rec.title, 1);
          if (full.data?.[0]) {
            window.openAnimeModal(full.data[0]);
          } else {
            window.openAnimeModal(rec);
          }
        });
        grid.appendChild(card);
      });

      sec.style.display = 'block';
    } catch (e) {}
  }

  window.openAnimeModal = function (anime) {
    if (!anime) return;
    ensureModalDOM();
    currentAnime = anime;

    const overlay = document.getElementById('anime-modal-overlay');
    const title = anime.title_english || anime.title || 'Unknown Title';
    document.getElementById('modal-title').textContent = title;

    let altTitle = '';
    if (anime.title_japanese && anime.title_japanese !== title) {
      altTitle = anime.title_japanese;
    } else if (anime.title && anime.title !== title) {
      altTitle = anime.title;
    }
    document.getElementById('modal-title-orig').textContent = altTitle;

    const bannerStrip = document.getElementById('modal-banner-strip');
    if (anime.banner_image) {
      bannerStrip.style.backgroundImage = `url("${anime.banner_image}")`;
      bannerStrip.style.display = 'block';
    } else {
      bannerStrip.style.display = 'none';
    }

    const posterUrl = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
    const posterEl = document.getElementById('modal-poster');
    posterEl.src = posterUrl;
    posterEl.alt = title;

    document.getElementById('modal-score').textContent = `★ ${anime.score ? parseFloat(anime.score).toFixed(1) : 'N/A'}`;
    document.getElementById('modal-episodes').textContent = anime.episodes ? `${anime.episodes} eps` : 'Unknown';
    document.getElementById('modal-type').textContent = anime.type || 'TV';
    document.getElementById('modal-status').textContent = anime.status || 'Finished';
    document.getElementById('modal-year').textContent = anime.aired?.prop?.from?.year || '—';
    document.getElementById('modal-studio').textContent = anime.studio || anime.studios?.[0]?.name || '—';
    document.getElementById('modal-duration').textContent = anime.duration || '—';

    // Fixed URL typo: myanimelist.net (was myanimetalist.net)
    const extUrl = anime.url || (anime._provider === 'anilist'
      ? `https://anilist.co/anime/${anime.anilist_id || anime.mal_id}`
      : `https://myanimelist.net/anime/${anime.mal_id}`);
    document.getElementById('modal-external-link').href = extUrl;
    document.getElementById('modal-filler-link').href = `filler.html?anime=${encodeURIComponent(title)}`;

    const genresWrap = document.getElementById('modal-genres');
    genresWrap.innerHTML = '';
    if (Array.isArray(anime.genres) && anime.genres.length > 0) {
      anime.genres.forEach(g => {
        const tag = document.createElement('span');
        tag.className = 'modal-genre-tag';
        tag.textContent = g.name || g;
        genresWrap.appendChild(tag);
      });
    }

    document.getElementById('modal-synopsis').textContent =
      anime.synopsis || 'No detailed synopsis available for this title.';

    const trailerWrap = document.getElementById('modal-trailer-wrap');
    const trailerIframe = document.getElementById('modal-trailer-iframe');
    const trailerUrl = anime.trailer_url || anime.trailer?.embed_url;

    if (trailerUrl) {
      trailerIframe.src = trailerUrl;
      trailerWrap.style.display = 'block';
    } else {
      trailerIframe.src = '';
      trailerWrap.style.display = 'none';
    }

    syncModalWatchlistUI();
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Scroll modal back to top when switching between recommended anime
    const dialog = overlay.querySelector('.anime-modal-dialog');
    if (dialog) dialog.scrollTop = 0;

    loadSimilarAnime(anime);
  };

  window.closeAnimeModal = function () {
    const overlay = document.getElementById('anime-modal-overlay');
    if (!overlay) return;

    overlay.classList.remove('active');
    document.body.style.overflow = '';

    const trailerIframe = document.getElementById('modal-trailer-iframe');
    if (trailerIframe) {
      trailerIframe.src = '';
    }
  };

  window.renderSkeletonCards = function (containerId, count = 5) {
    const container = document.getElementById(containerId);
    if (!container) return;
    let html = '';
    for (let i = 0; i < count; i++) {
      html += '<div class="skeleton-card"></div>';
    }
    container.innerHTML = html;
  };
})();
