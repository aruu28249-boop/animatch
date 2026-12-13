// tests/ui_e2e.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(process.cwd());

function createMockDOM() {
  const byId = new Map();
  const listeners = new Map();

  function makeEl(tag = 'div') {
    const classes = new Set();
    const attrs = new Map();
    const children = [];
    const elListeners = new Map();
    const style = {};
    let _id = '';
    let _text = '';
    let _value = '';
    let _href = '';
    let _src = '';
    let _innerHTML = '';

    const el = {
      tagName: tag.toUpperCase(),
      style,
      dataset: {},
      children,
      options: [],
      selectedIndex: 0,
      tabIndex: 0,
      classList: {
        add: (...c) => c.forEach(x => classes.add(x)),
        remove: (...c) => c.forEach(x => classes.delete(x)),
        toggle: (c, force) => {
          if (force === undefined) {
            if (classes.has(c)) classes.delete(c); else classes.add(c);
          } else if (force) classes.add(c);
          else classes.delete(c);
        },
        contains: c => classes.has(c),
      },
      set className(val) {
        classes.clear();
        String(val || '').split(/\s+/).filter(Boolean).forEach(c => classes.add(c));
      },
      get className() {
        return [...classes].join(' ');
      },
      set id(val) {
        _id = val;
        if (val) byId.set(val, el);
      },
      get id() { return _id; },
      set textContent(val) { _text = String(val ?? ''); },
      get textContent() { return _text; },
      set value(val) { _value = String(val ?? ''); },
      get value() { return _value; },
      set href(val) { _href = String(val ?? ''); },
      get href() { return _href; },
      set src(val) { _src = String(val ?? ''); },
      get src() { return _src; },
      setAttribute: (k, v) => attrs.set(k, String(v)),
      getAttribute: k => attrs.get(k) ?? null,
      addEventListener: (evt, fn) => {
        if (!elListeners.has(evt)) elListeners.set(evt, []);
        elListeners.get(evt).push(fn);
      },
      dispatchEvent: (evt) => {
        const list = elListeners.get(evt.type) || [];
        list.forEach(fn => fn(evt));
      },
      click: () => {
        (elListeners.get('click') || []).forEach(fn => fn({ target: el, stopPropagation: () => {} }));
        if (typeof el.onclick === 'function') el.onclick({ target: el, stopPropagation: () => {} });
      },
      appendChild: (child) => {
        children.push(child);
        if (child.tagName === 'OPTION') el.options.push(child);
        return child;
      },
      append: (...nodes) => nodes.forEach(n => el.appendChild(n)),
      replaceWith: () => {},
      closest: () => null,
      focus: () => {},
      querySelector: (sel) => {
        if (sel.startsWith('#')) return byId.get(sel.slice(1)) || null;
        return null;
      },
      querySelectorAll: () => [],
      set innerHTML(html) {
        _innerHTML = String(html || '');
        children.length = 0;
        // Register any id="..." in static HTML templates so getElementById finds them
        const idMatches = [..._innerHTML.matchAll(/id="([^"]+)"/g)];
        for (const m of idMatches) {
          if (!byId.has(m[1])) {
            const sub = makeEl('div');
            sub.id = m[1];
            byId.set(m[1], sub);
          }
        }
      },
      get innerHTML() { return _innerHTML; },
    };
    return el;
  }

  const body = makeEl('body');
  const doc = {
    body,
    activeElement: body,
    createElement: tag => makeEl(tag),
    getElementById: id => byId.get(id) || null,
    querySelector: (sel) => {
      if (sel === 'nav .nav-right') {
        if (!byId.has('__nav_right')) {
          const navR = makeEl('div');
          byId.set('__nav_right', navR);
        }
        return byId.get('__nav_right');
      }
      return null;
    },
    querySelectorAll: () => [],
    addEventListener: (evt, fn) => {
      if (!listeners.has(evt)) listeners.set(evt, []);
      listeners.get(evt).push(fn);
    },
    trigger: (evtName, payload = {}) => {
      (listeners.get(evtName) || []).forEach(fn => fn(payload));
    },
  };

  return { doc, byId };
}

test('AniAPI performs Jikan -> AniList failover and sessionStorage caching', async () => {
  const storageMap = new Map();
  const mockSessionStorage = {
    get length() { return storageMap.size; },
    key: i => [...storageMap.keys()][i],
    getItem: k => storageMap.get(k) ?? null,
    setItem: (k, v) => storageMap.set(k, String(v)),
    removeItem: k => storageMap.delete(k),
  };

  let calls = [];
  const mockFetch = async (url) => {
    calls.push(url);
    if (url.includes('api.jikan.moe')) {
      return { ok: false, status: 504 };
    }
    return {
      ok: true,
      json: async () => ({
        data: {
          Page: {
            pageInfo: { total: 1, hasNextPage: false },
            media: [{
              id: 9253,
              idMal: 9253,
              title: { english: 'Steins;Gate', romaji: 'Steins;Gate', native: 'シュタインズ・ゲート' },
              coverImage: { extraLarge: 'https://img.test/sg.jpg' },
              averageScore: 91,
              episodes: 24,
              duration: 24,
              genres: ['Sci-Fi', 'Thriller'],
              seasonYear: 2011,
              format: 'TV',
              status: 'FINISHED',
              description: 'El Psy Kongroo.',
              studios: { nodes: [{ name: 'White Fox' }] },
              siteUrl: 'https://anilist.co/anime/9253',
            }],
          },
        },
      }),
    };
  };

  const sandbox = {
    console,
    fetch: mockFetch,
    AbortController,
    setTimeout,
    clearTimeout,
    sessionStorage: mockSessionStorage,
    window: { location: { hostname: 'localhost' } },
  };
  vm.createContext(sandbox);
  const apiSrc = fs.readFileSync(path.join(ROOT, 'js/core/api.js'), 'utf8');
  vm.runInContext(apiSrc + '\nthis.AniAPI = AniAPI;', sandbox);

  // First call: Jikan 504 -> falls back to AniList
  const res1 = await sandbox.AniAPI.fetchGenreMix(24, 62, 1, 10);
  assert.equal(res1.source, 'anilist');
  assert.equal(res1.data[0].title, 'Steins;Gate');
  assert.equal(calls.length, 2);

  // Second call: served from cache (0 extra fetch calls)
  const res2 = await sandbox.AniAPI.fetchGenreMix(24, 62, 1, 10);
  assert.equal(res2.data[0].title, 'Steins;Gate');
  assert.equal(calls.length, 2);
});

test('Modal, UI Cards, Watchlist Drawer, and Command Palette render cleanly in DOM', () => {
  const { doc, byId } = createMockDOM();
  const localMap = new Map();
  const mockLocalStorage = {
    getItem: k => localMap.get(k) ?? null,
    setItem: (k, v) => localMap.set(k, String(v)),
  };

  const sandbox = {
    console,
    document: doc,
    window: { location: { href: 'http://localhost/index.html', hostname: 'localhost' } },
    localStorage: mockLocalStorage,
    requestAnimationFrame: fn => fn(),
    setTimeout: () => 0,
    clearTimeout: () => {},
    URL,
  };
  sandbox.window.document = doc;
  vm.createContext(sandbox);

  const storeSrc = fs.readFileSync(path.join(ROOT, 'js/core/store.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(ROOT, 'js/core/ui.js'), 'utf8');
  const modalSrc = fs.readFileSync(path.join(ROOT, 'js/core/modal.js'), 'utf8');

  vm.runInContext(storeSrc + '\nthis.AniStore = AniStore;', sandbox);
  vm.runInContext(uiSrc + '\nthis.AniUI = AniUI;', sandbox);
  vm.runInContext(modalSrc, sandbox);
  sandbox.openAnimeModal = sandbox.window.openAnimeModal;
  sandbox.closeAnimeModal = sandbox.window.closeAnimeModal;

  doc.trigger('DOMContentLoaded');

  const sampleAnime = {
    mal_id: 16498,
    title: 'Shingeki no Kyojin',
    title_english: 'Attack on Titan',
    title_japanese: '進撃の巨人',
    score: 8.6,
    episodes: 25,
    type: 'TV',
    status: 'Finished Airing',
    studio: 'Wit Studio',
    synopsis: 'Humanity fights Titans.',
    trailer_url: 'https://www.youtube-nocookie.com/embed/MGRm4IzK1SQ',
    genres: [{ name: 'Action' }, { name: 'Drama' }],
    images: { jpg: { image_url: 'https://img.test/aot.jpg' } },
    aired: { prop: { from: { year: 2013 } } },
  };

  // Build card & bookmark into watchlist
  const card = sandbox.AniUI.createAnimeCard(sampleAnime, { rank: 1 });
  assert.equal(card.className, 'card');
  const bookmarkBtn = card.children.find(c => c.className.includes('card-bookmark-btn'));
  assert.ok(bookmarkBtn);
  bookmarkBtn.click();
  assert.equal(sandbox.AniStore.getStats().total, 1);

  // Open Modal & verify fixed myanimelist.net fallback + filler link + watchlist sync
  sandbox.openAnimeModal({ ...sampleAnime, url: '' });
  assert.equal(byId.get('modal-title').textContent, 'Attack on Titan');
  assert.equal(byId.get('modal-title-orig').textContent, '進撃の巨人');
  assert.equal(byId.get('modal-external-link').href, 'https://myanimelist.net/anime/16498');
  assert.ok(byId.get('modal-filler-link').href.includes('Attack%20on%20Titan'));
  assert.equal(byId.get('anime-modal-overlay').classList.contains('active'), true);

  // Close Modal clears trailer src
  sandbox.closeAnimeModal();
  assert.equal(byId.get('anime-modal-overlay').classList.contains('active'), false);
  assert.equal(byId.get('modal-trailer-iframe').src, '');

  // Open Watchlist Drawer & Command Palette
  sandbox.AniUI.openWatchlistDrawer();
  assert.equal(byId.get('am-watchlist-drawer').classList.contains('active'), true);
  sandbox.AniUI.openCommandPalette();
  assert.equal(byId.get('am-cmd-overlay').classList.contains('active'), true);
});

test('All Genre Mixer presets reference valid GENRES entries', () => {
  const genresSrc = fs.readFileSync(path.join(ROOT, 'js/pages/genres.js'), 'utf8');
  const { doc } = createMockDOM();
  const sandbox = {
    console,
    document: doc,
    window: { location: { href: 'http://localhost/genres.html', search: '' } },
    URLSearchParams,
  };
  vm.createContext(sandbox);
  vm.runInContext(genresSrc + '\nthis.GENRES = GENRES; this.PRESETS = PRESETS;', sandbox);

  const genreIds = new Set(sandbox.GENRES.map(g => g.id));
  assert.ok(sandbox.GENRES.length >= 20);
  assert.ok(sandbox.PRESETS.length >= 10);
  for (const p of sandbox.PRESETS) {
    assert.ok(genreIds.has(p.g1), `Preset ${p.label} has unknown g1=${p.g1}`);
    assert.ok(genreIds.has(p.g2), `Preset ${p.label} has unknown g2=${p.g2}`);
    assert.notEqual(p.g1, p.g2);
  }
});
