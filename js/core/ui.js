/**
 * AniMatch — Shared UI Shell & Utilities (js/core/ui.js)
 * Provides:
 * - Toast notifications
 * - Safe anime card builder with Watchlist bookmark toggle
 * - Global Slide-Over Watchlist Drawer (accessible from navbar on all pages)
 * - Global Command Palette (Ctrl+K / /) for instant navigation & search
 */

const AniUI = (function () {
  let activeFilter = 'all';

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, variant = 'info') {
    if (typeof document === 'undefined') return;
    let stack = document.getElementById('am-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'am-toast-stack';
      document.body.appendChild(stack);
    }

    const toast = document.createElement('div');
    toast.className = `am-toast am-toast-${variant}`;
    toast.textContent = message;
    stack.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 250);
    }, 2600);
  }

  /**
   * Build a safe anime card DOM element (used on Home & reusable everywhere).
   */
  function createAnimeCard(anime, options = {}) {
    const { rank = null, onClick = null, showBookmark = true } = options;
    const card = document.createElement('div');
    card.className = 'card';
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Open details for ${anime.title_english || anime.title || 'anime'}`);

    card.addEventListener('click', (e) => {
      if (e.target.closest('.card-bookmark-btn')) return;
      if (onClick) onClick(anime);
      else if (typeof window.openAnimeModal === 'function') window.openAnimeModal(anime);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (onClick) onClick(anime);
        else if (typeof window.openAnimeModal === 'function') window.openAnimeModal(anime);
      }
    });

    const imgUrl = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
    if (imgUrl) {
      const img = document.createElement('img');
      img.src = imgUrl;
      img.alt = anime.title || 'Anime poster';
      img.loading = 'lazy';
      img.onerror = () => {
        const ph = document.createElement('div');
        ph.className = 'card-poster-fallback';
        ph.textContent = (anime.title || '?')[0].toUpperCase();
        img.replaceWith(ph);
      };
      card.appendChild(img);
    } else {
      const ph = document.createElement('div');
      ph.className = 'card-poster-fallback';
      ph.textContent = (anime.title || '?')[0].toUpperCase();
      card.appendChild(ph);
    }

    if (rank !== null) {
      const rankEl = document.createElement('div');
      rankEl.className = 'card-rank';
      rankEl.textContent = String(rank).padStart(2, '0');
      card.appendChild(rankEl);
    }

    if (showBookmark && typeof AniStore !== 'undefined') {
      const inList = Boolean(AniStore.getEntry(anime));
      const bBtn = document.createElement('button');
      bBtn.type = 'button';
      bBtn.className = `card-bookmark-btn ${inList ? 'saved' : ''}`;
      bBtn.title = inList ? 'Saved in Watchlist' : 'Quick save to Watchlist';
      bBtn.setAttribute('aria-label', bBtn.title);
      bBtn.textContent = inList ? '★' : '+';
      bBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const existing = AniStore.getEntry(anime);
        if (existing) {
          AniStore.removeFromWatchlist(anime);
          bBtn.classList.remove('saved');
          bBtn.textContent = '+';
          showToast(`Removed "${anime.title}" from Watchlist`);
        } else {
          AniStore.upsertWatchlist(anime, 'plan');
          bBtn.classList.add('saved');
          bBtn.textContent = '★';
          showToast(`Saved "${anime.title}" to Plan to Watch`, 'success');
        }
      });
      card.appendChild(bBtn);
    }

    const info = document.createElement('div');
    info.className = 'card-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'card-name';
    nameEl.textContent = anime.title_english || anime.title || 'Unknown';
    info.appendChild(nameEl);

    const scoreEl = document.createElement('div');
    scoreEl.className = 'card-score';
    scoreEl.textContent = `★ ${anime.score ?? 'N/A'}`;
    info.appendChild(scoreEl);

    const epEl = document.createElement('div');
    epEl.className = 'card-ep';
    epEl.textContent = `${anime.episodes ? anime.episodes + ' eps' : (anime.type || 'TV')}`;
    info.appendChild(epEl);

    card.appendChild(info);
    return card;
  }

  // ── NAVBAR ENHANCEMENTS (Watchlist & Ctrl+K) ──
  function injectNavActions() {
    if (typeof document === 'undefined') return;
    const navRight = document.querySelector('nav .nav-right');
    if (!navRight || document.getElementById('am-watchlist-trigger')) return;

    const cmdBtn = document.createElement('button');
    cmdBtn.type = 'button';
    cmdBtn.id = 'am-cmd-trigger';
    cmdBtn.className = 'nav-action-btn';
    cmdBtn.title = 'Quick Command Palette (Ctrl+K)';
    cmdBtn.innerHTML = '<span class="nav-kbd-dot">⌘</span><span class="nav-btn-label">CTRL+K</span>';
    cmdBtn.addEventListener('click', openCommandPalette);

    const wlBtn = document.createElement('button');
    wlBtn.type = 'button';
    wlBtn.id = 'am-watchlist-trigger';
    wlBtn.className = 'nav-action-btn nav-wl-btn';
    wlBtn.title = 'Open My Watchlist';
    wlBtn.innerHTML = '<span>★ LIST</span><span class="wl-badge" id="am-wl-count">0</span>';
    wlBtn.addEventListener('click', openWatchlistDrawer);

    navRight.appendChild(cmdBtn);
    navRight.appendChild(wlBtn);
    updateWatchlistBadge();
  }

  function updateWatchlistBadge() {
    if (typeof document === 'undefined' || typeof AniStore === 'undefined') return;
    const badge = document.getElementById('am-wl-count');
    if (!badge) return;
    const stats = AniStore.getStats();
    badge.textContent = String(stats.total);
    badge.classList.toggle('has-items', stats.total > 0);
  }

  // ── WATCHLIST DRAWER ──
  function ensureWatchlistDrawer() {
    if (document.getElementById('am-watchlist-drawer')) return;
    const backdrop = document.createElement('div');
    backdrop.id = 'am-watchlist-backdrop';
    backdrop.addEventListener('click', closeWatchlistDrawer);

    const drawer = document.createElement('aside');
    drawer.id = 'am-watchlist-drawer';
    drawer.setAttribute('aria-label', 'My Anime Watchlist');
    drawer.innerHTML = `
      <div class="wl-header">
        <div>
          <div class="wl-eyebrow">// LOCAL PERSISTENCE</div>
          <h3>MY WATCHLIST</h3>
        </div>
        <button type="button" class="wl-close" id="am-wl-close" aria-label="Close watchlist">✕</button>
      </div>
      <div class="wl-stats-bar" id="am-wl-stats"></div>
      <div class="wl-tabs" id="am-wl-tabs">
        <button type="button" class="wl-tab active" data-status="all">All</button>
        <button type="button" class="wl-tab" data-status="watching">Watching</button>
        <button type="button" class="wl-tab" data-status="plan">Plan</button>
        <button type="button" class="wl-tab" data-status="completed">Done</button>
        <button type="button" class="wl-tab" data-status="dropped">Dropped</button>
      </div>
      <div class="wl-list" id="am-wl-list"></div>
      <div class="wl-footer">
        <button type="button" class="wl-foot-btn" id="am-wl-export">EXPORT JSON</button>
        <button type="button" class="wl-foot-btn" id="am-wl-import">IMPORT JSON</button>
        <input type="file" id="am-wl-file" accept=".json,application/json" style="display:none;">
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    document.getElementById('am-wl-close').addEventListener('click', closeWatchlistDrawer);
    document.querySelectorAll('#am-wl-tabs .wl-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset.status;
        document.querySelectorAll('#am-wl-tabs .wl-tab').forEach(b => b.classList.toggle('active', b === btn));
        renderWatchlistDrawer();
      });
    });

    document.getElementById('am-wl-export').addEventListener('click', () => {
      if (typeof AniStore === 'undefined') return;
      const blob = new Blob([AniStore.exportJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `animatch-watchlist-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Watchlist exported as JSON', 'success');
    });

    const fileInput = document.getElementById('am-wl-file');
    document.getElementById('am-wl-import').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const total = AniStore.importJSON(text);
        renderWatchlistDrawer();
        showToast(`Imported watchlist (${total} total titles)`, 'success');
      } catch (err) {
        showToast('Invalid JSON backup file', 'error');
      }
      fileInput.value = '';
    });
  }

  function renderWatchlistDrawer() {
    if (typeof AniStore === 'undefined') return;
    const statsEl = document.getElementById('am-wl-stats');
    const listEl = document.getElementById('am-wl-list');
    if (!statsEl || !listEl) return;

    const stats = AniStore.getStats();
    statsEl.innerHTML = `
      <span><b>${stats.total}</b> TITLES</span>
      <span><b>${stats.watching}</b> WATCHING</span>
      <span><b>${stats.completed}</b> DONE</span>
      <span><b>${stats.episodesWatched}</b> EPS</span>
    `;

    const items = AniStore.listWatchlist(activeFilter);
    listEl.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'wl-empty';
      empty.textContent = activeFilter === 'all'
        ? '// Your watchlist is empty. Click ★ or + on any anime to save it.'
        : `// No anime in "${activeFilter}".`;
      listEl.appendChild(empty);
      return;
    }

    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'wl-item';

      const img = document.createElement('img');
      img.src = item.poster || '';
      img.alt = item.title;
      img.addEventListener('click', () => {
        closeWatchlistDrawer();
        if (typeof window.openAnimeModal === 'function') {
          window.openAnimeModal({
            ...item,
            images: { jpg: { image_url: item.poster, large_image_url: item.poster } },
          });
        }
      });

      const body = document.createElement('div');
      body.className = 'wl-item-body';

      const title = document.createElement('div');
      title.className = 'wl-item-title';
      title.textContent = item.title;
      title.addEventListener('click', () => img.click());

      const controls = document.createElement('div');
      controls.className = 'wl-item-controls';

      const select = document.createElement('select');
      select.className = 'wl-status-select';
      [
        ['watching', 'Watching'],
        ['plan', 'Plan to Watch'],
        ['completed', 'Completed'],
        ['dropped', 'Dropped'],
      ].forEach(([val, lbl]) => {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = lbl;
        if (item.status === val) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener('change', () => {
        AniStore.upsertWatchlist(item, select.value);
        renderWatchlistDrawer();
      });

      const epWrap = document.createElement('div');
      epWrap.className = 'wl-ep-wrap';

      const dec = document.createElement('button');
      dec.type = 'button';
      dec.className = 'wl-ep-btn';
      dec.textContent = '−';
      dec.addEventListener('click', () => {
        AniStore.setProgress(item.key, -1);
        renderWatchlistDrawer();
      });

      const epText = document.createElement('span');
      epText.className = 'wl-ep-text';
      epText.textContent = `${item.progress || 0}/${item.episodes || '?'}`;

      const inc = document.createElement('button');
      inc.type = 'button';
      inc.className = 'wl-ep-btn';
      inc.textContent = '+';
      inc.addEventListener('click', () => {
        AniStore.setProgress(item.key, 1);
        renderWatchlistDrawer();
      });

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'wl-del-btn';
      del.title = 'Remove from watchlist';
      del.textContent = '✕';
      del.addEventListener('click', () => {
        AniStore.removeFromWatchlist(item.key);
        renderWatchlistDrawer();
      });

      epWrap.append(dec, epText, inc);
      controls.append(select, epWrap, del);
      body.append(title, controls);
      row.append(img, body);
      listEl.appendChild(row);
    });
  }

  function openWatchlistDrawer() {
    ensureWatchlistDrawer();
    renderWatchlistDrawer();
    document.getElementById('am-watchlist-backdrop').classList.add('active');
    document.getElementById('am-watchlist-drawer').classList.add('active');
  }

  function closeWatchlistDrawer() {
    const b = document.getElementById('am-watchlist-backdrop');
    const d = document.getElementById('am-watchlist-drawer');
    if (b) b.classList.remove('active');
    if (d) d.classList.remove('active');
  }

  // ── COMMAND PALETTE (Ctrl+K or /) ──
  const QUICK_COMMANDS = [
    { label: 'Home — Mood Oracle & Discovery', sub: 'index.html', href: 'index.html', tag: 'PAGE' },
    { label: 'Year-Wise Rankings (1980–2026)', sub: 'yearwise.html', href: 'yearwise.html', tag: 'PAGE' },
    { label: 'Filler Checker & Episode Guide', sub: 'filler.html', href: 'filler.html', tag: 'PAGE' },
    { label: 'Genre Mixer — Dual Crossover', sub: 'genres.html', href: 'genres.html', tag: 'PAGE' },
    { label: 'Open My Watchlist Drawer', sub: 'Saved anime & episode progress', action: () => openWatchlistDrawer(), tag: 'LIST' },
    { label: 'Hidden Gems Discovery', sub: 'High-rated under-watched anime', href: 'index.html?mode=gems', tag: 'MODE' },
    { label: 'Currently Airing Anime', sub: 'Live seasonal releases', href: 'index.html?mode=airing', tag: 'MODE' },
    { label: 'Surprise Roulette', sub: 'Roll a random top anime', href: 'index.html?mode=roulette', tag: 'FUN' },
    { label: 'Filler Check: Naruto Shippuden', sub: 'Jump directly to filler breakdown', href: 'filler.html?anime=naruto-shippuden', tag: 'FILLER' },
    { label: 'Filler Check: One Piece', sub: 'Jump directly to filler breakdown', href: 'filler.html?anime=one-piece', tag: 'FILLER' },
    { label: 'Filler Check: Bleach', sub: 'Jump directly to filler breakdown', href: 'filler.html?anime=bleach', tag: 'FILLER' },
  ];

  function ensureCommandPalette() {
    if (document.getElementById('am-cmd-overlay')) return;
    const overlay = document.createElement('div');
    overlay.id = 'am-cmd-overlay';
    overlay.innerHTML = `
      <div class="am-cmd-box" role="dialog" aria-modal="true" aria-label="Quick Command Palette">
        <div class="am-cmd-input-wrap">
          <span class="am-cmd-prefix">&gt;_</span>
          <input type="text" id="am-cmd-input" placeholder="Jump to page, check filler, or search any anime..." autocomplete="off">
          <button type="button" class="am-cmd-esc" id="am-cmd-close">ESC</button>
        </div>
        <div class="am-cmd-results" id="am-cmd-results"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeCommandPalette();
    });
    document.getElementById('am-cmd-close').addEventListener('click', closeCommandPalette);

    const input = document.getElementById('am-cmd-input');
    input.addEventListener('input', () => renderCommandResults(input.value));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = document.querySelector('#am-cmd-results .am-cmd-item');
        if (first) first.click();
      }
    });
  }

  function renderCommandResults(query = '') {
    const wrap = document.getElementById('am-cmd-results');
    if (!wrap) return;
    const q = query.trim().toLowerCase();
    wrap.innerHTML = '';

    const matches = QUICK_COMMANDS.filter(c =>
      !q || c.label.toLowerCase().includes(q) || c.sub.toLowerCase().includes(q)
    );

    if (q.length >= 2) {
      const searchItem = document.createElement('button');
      searchItem.type = 'button';
      searchItem.className = 'am-cmd-item am-cmd-search';
      searchItem.innerHTML = `
        <span class="am-cmd-tag">SEARCH</span>
        <span class="am-cmd-text"><b>Search anime: "${escapeHtml(query.trim())}"</b><small>Open live search on Home</small></span>
      `;
      searchItem.addEventListener('click', () => {
        closeCommandPalette();
        window.location.href = `index.html?q=${encodeURIComponent(query.trim())}`;
      });
      wrap.appendChild(searchItem);

      const fillerItem = document.createElement('button');
      fillerItem.type = 'button';
      fillerItem.className = 'am-cmd-item';
      fillerItem.innerHTML = `
        <span class="am-cmd-tag">FILLER</span>
        <span class="am-cmd-text"><b>Check fillers for "${escapeHtml(query.trim())}"</b><small>Open Filler Checker</small></span>
      `;
      fillerItem.addEventListener('click', () => {
        closeCommandPalette();
        window.location.href = `filler.html?anime=${encodeURIComponent(query.trim())}`;
      });
      wrap.appendChild(fillerItem);
    }

    matches.forEach(cmd => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'am-cmd-item';
      item.innerHTML = `
        <span class="am-cmd-tag">${cmd.tag}</span>
        <span class="am-cmd-text"><b>${escapeHtml(cmd.label)}</b><small>${escapeHtml(cmd.sub)}</small></span>
      `;
      item.addEventListener('click', () => {
        closeCommandPalette();
        if (cmd.action) cmd.action();
        else if (cmd.href) window.location.href = cmd.href;
      });
      wrap.appendChild(item);
    });
  }

  function openCommandPalette() {
    ensureCommandPalette();
    const overlay = document.getElementById('am-cmd-overlay');
    const input = document.getElementById('am-cmd-input');
    input.value = '';
    renderCommandResults('');
    overlay.classList.add('active');
    setTimeout(() => input.focus(), 20);
  }

  function closeCommandPalette() {
    const overlay = document.getElementById('am-cmd-overlay');
    if (overlay) overlay.classList.remove('active');
  }

  // Global keyboard shortcuts & init
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
      injectNavActions();
      if (typeof AniStore !== 'undefined') {
        AniStore.subscribe(() => updateWatchlistBadge());
      }
    });

    document.addEventListener('keydown', (e) => {
      const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      const isSlash = e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
      if (isCtrlK || isSlash) {
        e.preventDefault();
        openCommandPalette();
      } else if (e.key === 'Escape') {
        closeCommandPalette();
        closeWatchlistDrawer();
      }
    });
  }

  return {
    escapeHtml,
    showToast,
    createAnimeCard,
    openWatchlistDrawer,
    closeWatchlistDrawer,
    openCommandPalette,
    closeCommandPalette,
    updateWatchlistBadge,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AniUI;
}
