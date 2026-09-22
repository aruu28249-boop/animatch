/**
 * AniMatch — Anime Detail Modal Component (modal.js)
 * Manages the full-screen cyberpunk modal overlay for viewing synopsis,
 * trailers, studio info, ratings, and external links for any anime card.
 */

(function () {
  let modalCreated = false;

  function ensureModalDOM() {
    if (modalCreated || document.getElementById('anime-modal-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'anime-modal-overlay';
    overlay.innerHTML = `
      <div class="anime-modal-dialog" role="dialog" aria-modal="true">
        <button class="modal-close-btn" onclick="closeAnimeModal()" aria-label="Close modal">✕</button>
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
            </div>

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
          </div>

        </div>
      </div>
    `;

    document.body.appendChild(overlay);

    // Backdrop click dismiss
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeAnimeModal();
      }
    });

    // Esc key listener
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('active')) {
        closeAnimeModal();
      }
    });

    modalCreated = true;
  }

  /**
   * Open the modal populated with anime details
   */
  window.openAnimeModal = function (anime) {
    if (!anime) return;
    ensureModalDOM();

    const overlay = document.getElementById('anime-modal-overlay');

    // Populate data
    const title = anime.title_english || anime.title || 'Unknown Title';
    document.getElementById('modal-title').textContent = title;
    
    const altTitle = anime.title_japanese || anime.title_english ? (anime.title !== anime.title_english ? anime.title : '') : '';
    document.getElementById('modal-title-orig').textContent = altTitle;

    const posterUrl = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
    document.getElementById('modal-poster').src = posterUrl;
    document.getElementById('modal-poster').alt = title;

    document.getElementById('modal-score').textContent = `★ ${anime.score ? parseFloat(anime.score).toFixed(1) : 'N/A'}`;
    document.getElementById('modal-episodes').textContent = anime.episodes ? `${anime.episodes} eps` : 'Unknown';
    document.getElementById('modal-type').textContent = anime.type || 'TV';
    document.getElementById('modal-status').textContent = anime.status || 'Finished';
    document.getElementById('modal-year').textContent = anime.aired?.prop?.from?.year || '—';

    // Studio
    const studio = anime.studio || anime.studios?.[0]?.name || '—';
    document.getElementById('modal-studio').textContent = studio;

    // External link
    const extUrl = anime.url || `https://myanimetalist.net/anime/${anime.mal_id}`;
    document.getElementById('modal-external-link').href = extUrl;

    // Genres
    const genresWrap = document.getElementById('modal-genres');
    genresWrap.innerHTML = '';
    if (anime.genres && anime.genres.length > 0) {
      anime.genres.forEach(g => {
        const tag = document.createElement('span');
        tag.className = 'modal-genre-tag';
        tag.textContent = g.name || g;
        genresWrap.appendChild(tag);
      });
    }

    // Synopsis
    const synopsis = anime.synopsis || 'No detailed synopsis available for this title.';
    document.getElementById('modal-synopsis').textContent = synopsis;

    // Trailer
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

    // Show overlay
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  /**
   * Close the modal and stop video audio
   */
  window.closeAnimeModal = function () {
    const overlay = document.getElementById('anime-modal-overlay');
    if (!overlay) return;

    overlay.classList.remove('active');
    document.body.style.overflow = '';

    // Clear trailer iframe source to stop video playback
    const trailerIframe = document.getElementById('modal-trailer-iframe');
    if (trailerIframe) {
      trailerIframe.src = '';
    }
  };

  /**
   * Helper: Render skeleton shimmer placeholder cards
   */
  window.renderSkeletonCards = function (containerId, count = 5) {
    const container = document.getElementById(containerId);
    if (!container) return;
    let html = '';
    for (let i = 0; i < count; i++) {
      html += `<div class="skeleton-card"></div>`;
    }
    container.innerHTML = html;
  };
})();
