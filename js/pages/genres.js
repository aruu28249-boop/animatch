/**
 * AniMatch — Genre Mixer (js/pages/genres.js)
 */

const GENRES = [
  { id: 1,  name: 'Action' },
  { id: 2,  name: 'Adventure' },
  { id: 4,  name: 'Comedy' },
  { id: 8,  name: 'Drama' },
  { id: 10, name: 'Fantasy' },
  { id: 14, name: 'Horror' },
  { id: 7,  name: 'Mystery' },
  { id: 22, name: 'Romance' },
  { id: 24, name: 'Sci-Fi' },
  { id: 36, name: 'Slice of Life' },
  { id: 30, name: 'Sports' },
  { id: 37, name: 'Supernatural' },
  { id: 41, name: 'Suspense' },
  { id: 18, name: 'Mecha' },
  { id: 38, name: 'Military' },
  { id: 17, name: 'Martial Arts' },
  { id: 40, name: 'Psychological' },
  { id: 23, name: 'School' },
  { id: 62, name: 'Isekai' },
  { id: 46, name: 'Award Winning' },
];

const PRESETS = [
  { label: 'Battle Scholar',  g1: 1,  g2: 23, note: 'Action × School' },
  { label: 'Dark Fantasy',    g1: 10, g2: 40, note: 'Fantasy × Psychological' },
  { label: 'Love & Laughs',   g1: 22, g2: 4,  note: 'Romance × Comedy' },
  { label: 'Space Horror',    g1: 24, g2: 14, note: 'Sci-Fi × Horror' },
  { label: 'Martial Mystic',  g1: 17, g2: 37, note: 'Martial Arts × Supernatural' },
  { label: 'Tragic Slice',    g1: 36, g2: 8,  note: 'Slice of Life × Drama' },
  { label: 'Mecha War',       g1: 18, g2: 38, note: 'Mecha × Military' },
  { label: 'Isekai Quest',    g1: 62, g2: 2,  note: 'Isekai × Adventure' },
  { label: 'Mind Games',      g1: 41, g2: 7,  note: 'Suspense × Mystery' },
  { label: 'Sports Spirit',   g1: 30, g2: 8,  note: 'Sports × Drama' },
];

let selectedG1 = null;
let selectedG2 = null;
let currentPage = 1;
let totalResults = 0;
let isFetching = false;

document.addEventListener('DOMContentLoaded', () => {
  renderGenreTags();
  renderPresets();

  const params = new URLSearchParams(window.location.search);
  const g1 = parseInt(params.get('g1'), 10);
  const g2 = parseInt(params.get('g2'), 10);
  if (g1 && g2 && g1 !== g2) {
    applyPreset({ g1, g2 });
  }
});

function renderGenreTags() {
  const g1Wrap = document.getElementById('tags-g1');
  const g2Wrap = document.getElementById('tags-g2');

  GENRES.forEach(g => {
    const t1 = document.createElement('button');
    t1.type = 'button';
    t1.className = 'genre-tag';
    t1.dataset.id = g.id;
    t1.textContent = g.name;
    t1.onclick = () => selectGenre(1, g.id, g.name, t1);
    g1Wrap.appendChild(t1);

    const t2 = document.createElement('button');
    t2.type = 'button';
    t2.className = 'genre-tag';
    t2.dataset.id = g.id;
    t2.textContent = g.name;
    t2.onclick = () => selectGenre(2, g.id, g.name, t2);
    g2Wrap.appendChild(t2);
  });
}

function selectGenre(panel, id, name, el) {
  if (panel === 1) {
    document.querySelectorAll('#tags-g1 .genre-tag').forEach(t => t.classList.remove('selected-red'));
    selectedG1 = id;
    el.classList.add('selected-red');
    const disp = document.getElementById('display-g1');
    disp.textContent = name;
    disp.classList.remove('empty');
  } else {
    document.querySelectorAll('#tags-g2 .genre-tag').forEach(t => t.classList.remove('selected-teal'));
    selectedG2 = id;
    el.classList.add('selected-teal');
    const disp = document.getElementById('display-g2');
    disp.textContent = name;
    disp.classList.remove('empty');
  }
  updateMixButton();
}

function updateMixButton() {
  const btn = document.getElementById('btn-mix');
  btn.disabled = !(selectedG1 && selectedG2);
}

function clearSelections() {
  selectedG1 = null;
  selectedG2 = null;

  document.querySelectorAll('.genre-tag').forEach(t => {
    t.classList.remove('selected-red', 'selected-teal');
  });

  const d1 = document.getElementById('display-g1');
  d1.textContent = 'PICK ONE';
  d1.classList.add('empty');

  const d2 = document.getElementById('display-g2');
  d2.textContent = 'PICK ONE';
  d2.classList.add('empty');

  document.getElementById('results-display').style.display = 'none';
  updateMixButton();
  showWelcome();
}

function renderPresets() {
  const wrap = document.getElementById('preset-chips');
  PRESETS.forEach(p => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'preset-chip';
    chip.innerHTML = `${p.label}<span class="combo-genres">${p.note}</span>`;
    chip.onclick = () => applyPreset(p);
    wrap.appendChild(chip);
  });
}

function applyPreset(p) {
  const g1 = GENRES.find(g => g.id === p.g1);
  const g2 = GENRES.find(g => g.id === p.g2);
  if (!g1 || !g2) return;

  document.querySelectorAll('#tags-g1 .genre-tag').forEach(t => {
    t.classList.toggle('selected-red', parseInt(t.dataset.id, 10) === p.g1);
  });
  selectedG1 = p.g1;
  const d1 = document.getElementById('display-g1');
  d1.textContent = g1.name;
  d1.classList.remove('empty');

  document.querySelectorAll('#tags-g2 .genre-tag').forEach(t => {
    t.classList.toggle('selected-teal', parseInt(t.dataset.id, 10) === p.g2);
  });
  selectedG2 = p.g2;
  const d2 = document.getElementById('display-g2');
  d2.textContent = g2.name;
  d2.classList.remove('empty');

  updateMixButton();
  doMix();
}

function surpriseMix() {
  const pool = GENRES.filter(g => g.id !== 46);
  const i1 = Math.floor(Math.random() * pool.length);
  let i2 = Math.floor(Math.random() * pool.length);
  while (i2 === i1) i2 = Math.floor(Math.random() * pool.length);
  applyPreset({ g1: pool[i1].id, g2: pool[i2].id });
}

async function doMix() {
  if (!selectedG1 || !selectedG2 || isFetching) return;

  currentPage = 1;
  document.getElementById('cards-grid').innerHTML = '';
  document.getElementById('results-display').style.display = 'none';
  showLoading();

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('g1', selectedG1);
    url.searchParams.set('g2', selectedG2);
    window.history.replaceState({}, '', url);
  } catch {}

  await fetchAndRender(true);
}

async function loadMore() {
  if (isFetching) return;
  currentPage++;
  await fetchAndRender(false);
}

async function fetchAndRender(isFirstPage) {
  isFetching = true;
  const btn = document.getElementById('btn-mix');
  btn.disabled = true;

  const g1Name = GENRES.find(g => g.id === selectedG1)?.name || '';
  const g2Name = GENRES.find(g => g.id === selectedG2)?.name || '';
  const sort = document.getElementById('mix-sort')?.value || 'score';
  const format = document.getElementById('mix-format')?.value || 'ALL';

  try {
    const data = await AniAPI.fetchGenreMix(selectedG1, selectedG2, currentPage, 20, { sort, format });
    const results = data.data || [];
    totalResults = data.pagination?.items?.total || results.length;

    if (isFirstPage) {
      document.getElementById('cards-grid').innerHTML = '';
    }

    if (isFirstPage && results.length === 0) {
      document.getElementById('results-display').style.display = 'none';
      showEmpty();
      return;
    }

    hideAllStates();
    const grid = document.getElementById('cards-grid');

    results.forEach((anime, i) => {
      const rank = (currentPage - 1) * 20 + i + 1;
      const card = createCard(anime, rank, g1Name, g2Name);
      card.style.animationDelay = `${(i % 10) * 35}ms`;
      grid.appendChild(card);
    });

    if (isFirstPage) {
      document.getElementById('results-count').textContent = `${totalResults.toLocaleString()} ANIME`;
      const combo = document.getElementById('results-combo-label');
      combo.innerHTML = '';
      const s1 = document.createElement('span');
      s1.className = 'g1';
      s1.textContent = g1Name.toUpperCase();
      const sep = document.createElement('span');
      sep.className = 'sep';
      sep.textContent = ' ╳ ';
      const s2 = document.createElement('span');
      s2.className = 'g2';
      s2.textContent = g2Name.toUpperCase();
      combo.append(s1, sep, s2);
    }

    document.getElementById('results-display').style.display = 'block';
    const hasNext = Boolean(data.pagination?.has_next_page);
    document.getElementById('btn-load-more').disabled = !hasNext;

    updateTicker(g1Name, g2Name, totalResults);
  } catch (err) {
    console.error('Fetch error:', err);
    if (isFirstPage) {
      document.getElementById('results-display').style.display = 'none';
      showEmpty();
    }
  } finally {
    isFetching = false;
    updateMixButton();
  }
}

function createCard(anime, rank, g1Name, g2Name) {
  const card = document.createElement('div');
  card.className = 'anime-card';
  card.title = anime.title || '';
  card.onclick = (e) => {
    if (e.target.closest('.card-bookmark-btn')) return;
    openAnimeModal(anime);
  };

  const rankBadge = document.createElement('div');
  rankBadge.className = 'card-rank';
  rankBadge.textContent = `#${rank}`;
  card.appendChild(rankBadge);

  if (anime.score) {
    const scoreBadge = document.createElement('div');
    scoreBadge.className = 'card-score';
    scoreBadge.textContent = `★ ${Number(anime.score).toFixed(1)}`;
    card.appendChild(scoreBadge);
  }

  const posterUrl = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url;
  if (posterUrl) {
    const img = document.createElement('img');
    img.className = 'card-poster';
    img.src = posterUrl;
    img.alt = anime.title || 'Anime poster';
    img.loading = 'lazy';
    img.onerror = () => img.replaceWith(makePosterPlaceholder(anime.title));
    card.appendChild(img);
  } else {
    card.appendChild(makePosterPlaceholder(anime.title));
  }

  const info = document.createElement('div');
  info.className = 'card-info';

  const title = document.createElement('div');
  title.className = 'card-title';
  title.textContent = anime.title_english || anime.title || 'Unknown';
  info.appendChild(title);

  const genreWrap = document.createElement('div');
  genreWrap.className = 'card-genres';
  (anime.genres || []).slice(0, 4).forEach(g => {
    const tag = document.createElement('span');
    tag.className = 'card-genre-tag';
    if (g.name.toLowerCase() === g1Name.toLowerCase()) tag.classList.add('match-red');
    if (g.name.toLowerCase() === g2Name.toLowerCase()) tag.classList.add('match-teal');
    tag.textContent = g.name;
    genreWrap.appendChild(tag);
  });
  info.appendChild(genreWrap);

  const meta = document.createElement('div');
  meta.className = 'card-meta';
  const yrSpan = document.createElement('span');
  yrSpan.textContent = anime.aired?.prop?.from?.year || '—';
  const epSpan = document.createElement('span');
  epSpan.textContent = anime.episodes ? `${anime.episodes} eps` : anime.type || '—';
  meta.append(yrSpan, epSpan);
  info.appendChild(meta);

  card.appendChild(info);
  return card;
}

function makePosterPlaceholder(title) {
  const el = document.createElement('div');
  el.className = 'card-poster-placeholder';
  el.textContent = (title || '?')[0].toUpperCase();
  return el;
}

function showLoading() {
  hideAllStates();
  renderSkeletonCards('cards-grid', 8);
  document.getElementById('results-display').style.display = 'block';
}

function showWelcome() {
  hideAllStates();
  document.getElementById('welcome-state').style.display = '';
}

function showEmpty() {
  hideAllStates();
  document.getElementById('empty-state').classList.add('active');
}

function hideAllStates() {
  document.getElementById('welcome-state').style.display = 'none';
  document.getElementById('loading-state').classList.remove('active');
  document.getElementById('empty-state').classList.remove('active');
}

function updateTicker(g1, g2, count) {
  const ticker = document.getElementById('ticker-text');
  if (!ticker) return;
  ticker.textContent =
    ` ★ MIXING ${g1.toUpperCase()} × ${g2.toUpperCase()} ` +
    `★ ${count.toLocaleString()} ANIME FOUND ` +
    `★ RANKED BY SCORE ★ CLICK ANY CARD FOR DETAILS ★ ANIMATCH GENRE MIXER ★ `;
}
