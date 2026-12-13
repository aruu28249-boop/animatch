/**
 * AniMatch — Year-Wise Rankings (js/pages/yearwise.js)
 */

let currentYear = 2024;
const MIN_YEAR = 1980;
const MAX_YEAR = 2026;

function getEraLabel(year) {
  if (year < 1990) return '1980s RETRO';
  if (year < 2000) return '1990s GOLDEN';
  if (year < 2010) return '2000s CLASSIC';
  if (year < 2020) return '2010s PEAK';
  return '2020s MODERN';
}

function changeYear(direction) {
  const newYear = currentYear + direction;
  if (newYear < MIN_YEAR || newYear > MAX_YEAR) return;
  currentYear = newYear;
  updateYearDisplay();
  fetchYearAnime();
}

function jumpYear(year) {
  const clamped = Math.max(MIN_YEAR, Math.min(MAX_YEAR, Number(year) || 2024));
  currentYear = clamped;
  updateYearDisplay();
  fetchYearAnime();
}

function updateYearDisplay() {
  document.getElementById('year-display').textContent = currentYear;
  document.getElementById('year-label').textContent = currentYear;
  const slider = document.getElementById('year-slider');
  if (slider) slider.value = currentYear;
  const era = document.getElementById('era-badge');
  if (era) era.textContent = getEraLabel(currentYear);

  try {
    const url = new URL(window.location.href);
    url.searchParams.set('year', currentYear);
    window.history.replaceState({}, '', url);
  } catch {}
}

async function fetchYearAnime() {
  const podium = document.getElementById('podium');
  const yearList = document.getElementById('year-list');
  const format = document.getElementById('year-format')?.value || 'TV';
  const season = document.getElementById('year-season')?.value || 'ALL';

  renderSkeletonCards('podium', 3);
  yearList.innerHTML = '';

  try {
    const data = await AniAPI.fetchYear(currentYear, 10, { format, season });
    const list = data.data || [];

    if (list.length === 0) {
      podium.innerHTML = '<div class="year-loading">// No results found for this year/filter.</div>';
      return;
    }

    renderPodium(list.slice(0, 3));
    renderList(list.slice(3, 10));
    updateYearTicker(list);
  } catch (err) {
    podium.innerHTML = '<div class="year-loading">// Failed to load. Try again.</div>';
    console.error(err);
  }
}

function renderPodium(top3) {
  const podium = document.getElementById('podium');
  podium.innerHTML = '';

  const order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;
  const ranks = top3.length >= 2 ? [2, 1, 3] : [1];

  order.forEach((anime, i) => {
    const rank = ranks[i];
    const card = document.createElement('div');
    card.className = `podium-card rank-${rank}`;
    card.tabIndex = 0;
    card.onclick = () => openAnimeModal(anime);
    card.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openAnimeModal(anime);
      }
    };

    const img = document.createElement('img');
    img.src = anime.images?.jpg?.large_image_url || anime.images?.jpg?.image_url || '';
    img.alt = anime.title || 'Anime poster';
    img.loading = 'lazy';

    const rankEl = document.createElement('div');
    rankEl.className = 'podium-rank';
    rankEl.textContent = String(rank);

    const info = document.createElement('div');
    info.className = 'podium-info';

    const title = document.createElement('div');
    title.className = 'podium-title';
    title.textContent = anime.title_english || anime.title || 'Unknown';

    const score = document.createElement('div');
    score.className = 'podium-score';
    score.textContent = `★ ${anime.score ?? 'N/A'}`;

    const eps = document.createElement('div');
    eps.className = 'podium-eps';
    eps.textContent = `${anime.episodes ?? '?'} eps · ${anime.type || 'TV'}`;

    info.append(title, score, eps);
    card.append(img, rankEl, info);
    podium.appendChild(card);
  });
}

function renderList(animeList) {
  const yearList = document.getElementById('year-list');
  yearList.innerHTML = '';

  animeList.forEach((anime, i) => {
    const item = document.createElement('div');
    item.className = 'year-list-item';
    item.tabIndex = 0;
    item.onclick = () => openAnimeModal(anime);
    item.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openAnimeModal(anime);
      }
    };

    const rankEl = document.createElement('div');
    rankEl.className = 'list-rank';
    rankEl.textContent = String(i + 4);

    const img = document.createElement('img');
    img.src = anime.images?.jpg?.image_url || '';
    img.alt = anime.title || 'Anime poster';
    img.loading = 'lazy';

    const info = document.createElement('div');
    info.className = 'list-info';

    const title = document.createElement('div');
    title.className = 'list-title';
    title.textContent = anime.title_english || anime.title || 'Unknown';

    const meta = document.createElement('div');
    meta.className = 'list-meta';

    const scoreSpan = document.createElement('span');
    scoreSpan.className = 'list-score';
    scoreSpan.textContent = `★ ${anime.score ?? 'N/A'}`;

    const epsSpan = document.createElement('span');
    epsSpan.textContent = `${anime.episodes ?? '?'} eps`;

    const genreSpan = document.createElement('span');
    genreSpan.textContent = (anime.genres || []).slice(0, 2).map(g => g.name).join(' · ');

    meta.append(scoreSpan, epsSpan, genreSpan);
    info.append(title, meta);
    item.append(rankEl, img, info);
    yearList.appendChild(item);
  });
}

function updateYearTicker(list) {
  const ticker = document.getElementById('year-ticker');
  if (!ticker || !list.length) return;
  ticker.innerHTML = '';
  const summary = list.slice(0, 5).map((a, idx) => `#${idx + 1} ${a.title_english || a.title} (★${a.score ?? 'N/A'})`);
  [...summary, ...summary].forEach(txt => {
    const span = document.createElement('span');
    span.textContent = `● ${currentYear} — ${txt}`;
    ticker.appendChild(span);
  });
}

if (typeof document !== 'undefined') {
  const slider = document.getElementById('year-slider');
  if (slider) {
    slider.addEventListener('input', (e) => {
      currentYear = Number(e.target.value);
      updateYearDisplay();
    });
    slider.addEventListener('change', () => fetchYearAnime());
  }

  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (document.getElementById('anime-modal-overlay')?.classList.contains('active')) return;
    if (document.getElementById('am-cmd-overlay')?.classList.contains('active')) return;
    if (e.key === 'ArrowLeft') changeYear(-1);
    if (e.key === 'ArrowRight') changeYear(1);
  });

  const params = new URLSearchParams(window.location.search);
  const yearParam = parseInt(params.get('year'), 10);
  if (yearParam >= MIN_YEAR && yearParam <= MAX_YEAR) {
    currentYear = yearParam;
  }
  updateYearDisplay();
  fetchYearAnime();
}
