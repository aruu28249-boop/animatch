// tests/frontend.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(process.cwd());

// Load CJS-compatible frontend modules
const AniAPI = require(path.join(ROOT, 'js/core/api.js'));
const AniStore = require(path.join(ROOT, 'js/core/store.js'));
const fillerMod = require(path.join(ROOT, 'js/pages/filler.js'));
const appMod = require(path.join(ROOT, 'js/pages/app.js'));

test('data/fillers.json is valid and every entry satisfies required schema', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'data/fillers.json'), 'utf8');
  const db = JSON.parse(raw);
  const keys = Object.keys(db);
  assert.ok(keys.length >= 20, 'Expected at least 20 anime in fillers.json');

  for (const key of keys) {
    const item = db[key];
    assert.equal(typeof item.title, 'string');
    assert.equal(typeof item.total, 'number');
    assert.equal(typeof item.fillerCount, 'number');
    assert.equal(typeof item.fillerPct, 'number');
    assert.ok(Array.isArray(item.fillerEps));
    assert.ok(item.total > 0);
    assert.ok(item.fillerPct >= 0 && item.fillerPct <= 100);
  }
});

test('All HTML pages have valid internal CSS/JS/asset references and shared navigation', () => {
  const htmlFiles = ['index.html', 'filler.html', 'yearwise.html', 'genres.html'];
  for (const file of htmlFiles) {
    const content = fs.readFileSync(path.join(ROOT, file), 'utf8');
    // Verify shared nav & bottom-nav consistency
    assert.ok(content.includes('class="logo"'), `${file} missing shared .logo`);
    assert.ok(content.includes('class="bottom-nav"'), `${file} missing .bottom-nav`);
    assert.ok(content.includes('js/core/api.js'), `${file} missing api.js`);
    assert.ok(content.includes('js/core/store.js'), `${file} missing store.js`);
    assert.ok(content.includes('js/core/ui.js'), `${file} missing ui.js`);
    assert.ok(content.includes('js/core/modal.js'), `${file} missing modal.js`);

    // Check every local href/src resolves
    const matches = [...content.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1]);
    for (const ref of matches) {
      if (ref.startsWith('http') || ref.startsWith('/_vercel/') || ref === '#') continue;
      const target = ref.split('?')[0];
      assert.ok(fs.existsSync(path.join(ROOT, target)), `${file} references missing file: ${target}`);
    }
  }
});

test('AniAPI normalizes AniList and Jikan payloads and classifies tags vs genres properly', () => {
  const aniNorm = AniAPI.normalizeAniList({
    id: 5114,
    idMal: 5114,
    title: { english: 'Fullmetal Alchemist: Brotherhood', romaji: 'Hagane no Renkinjutsushi', native: '鋼の錬金術師' },
    coverImage: { extraLarge: 'https://img.test/fmab.jpg' },
    averageScore: 91,
    episodes: 64,
    duration: 24,
    format: 'TV',
    status: 'FINISHED',
    genres: ['Action', 'Adventure', 'Drama'],
    seasonYear: 2009,
    description: 'Two brothers search for a <b>Philosopher</b> Stone.',
    trailer: { site: 'youtube', id: 'abc123' },
    studios: { nodes: [{ name: 'Bones' }] },
    siteUrl: 'https://anilist.co/anime/5114',
  });

  assert.equal(aniNorm.score, 9.1);
  assert.equal(aniNorm.studio, 'Bones');
  assert.equal(aniNorm.synopsis, 'Two brothers search for a Philosopher Stone.');
  assert.equal(aniNorm.trailer_url, 'https://www.youtube-nocookie.com/embed/abc123');
  assert.equal(aniNorm.aired.prop.from.year, 2009);

  // Check AniList genre vs tag mapping (e.g., Isekai=62 -> tagIn, Action=1 -> genreIn)
  const filters = AniAPI.buildAniListFiltersFromGenreIds([1, 62, 23]);
  assert.deepEqual(filters.genreIn, ['Action']);
  assert.deepEqual(filters.tagIn, ['Isekai', 'School']);
});

test('AniStore manages watchlist CRUD, episode progress auto-status, and JSON export/import', () => {
  AniStore.clearWatchlist();
  const sample = {
    mal_id: 1,
    anilist_id: 1,
    _provider: 'anilist',
    title: 'Cowboy Bebop',
    episodes: 26,
    score: 8.9,
    images: { jpg: { image_url: 'https://img.test/bebop.jpg' } },
  };

  const added = AniStore.upsertWatchlist(sample, 'plan');
  assert.equal(added.status, 'plan');
  assert.equal(added.progress, 0);

  // Incrementing from 0 -> 1 moves status from 'plan' to 'watching'
  const progressed = AniStore.setProgress(sample, 1);
  assert.equal(progressed.progress, 1);
  assert.equal(progressed.status, 'watching');

  // Completing all 26 episodes auto-sets status to 'completed'
  const completed = AniStore.setProgress(sample, 26, true);
  assert.equal(completed.progress, 26);
  assert.equal(completed.status, 'completed');

  const stats = AniStore.getStats();
  assert.equal(stats.total, 1);
  assert.equal(stats.completed, 1);
  assert.equal(stats.episodesWatched, 26);

  const exported = AniStore.exportJSON();
  AniStore.clearWatchlist();
  assert.equal(AniStore.listWatchlist().length, 0);

  const count = AniStore.importJSON(exported);
  assert.equal(count, 1);
  assert.equal(AniStore.getEntry(sample).title, 'Cowboy Bebop');
});

test('Filler fuzzy matcher, alias resolution, and groupRanges work accurately', () => {
  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/fillers.json'), 'utf8'));

  // Exact, alias, punctuation, and typo tests
  assert.equal(fillerMod.findBestLocalMatch('op', db).slug, 'one-piece');
  assert.equal(fillerMod.findBestLocalMatch('aot', db).slug, 'attack-on-titan');
  assert.equal(fillerMod.findBestLocalMatch('Haikyu!!', db).slug, 'haikyu');
  assert.equal(fillerMod.findBestLocalMatch('narutto', db).slug, 'naruto');
  assert.equal(fillerMod.findBestLocalMatch('blech', db).slug, 'bleach');
  assert.equal(fillerMod.findBestLocalMatch('completely unknown xyz 999', db), null);

  assert.deepEqual(fillerMod.groupRanges([1, 2, 3, 7, 10, 11]), ['1–3', '7', '10–11']);
  assert.deepEqual(fillerMod.groupRanges([]), []);
});

test('Home mood detection scores keywords across moods', () => {
  assert.equal(appMod.detectMoodFromInput('dark horror vampire'), 'dark');
  assert.equal(appMod.detectMoodFromInput('psychological mind games betrayal'), 'mindgames');
  assert.equal(appMod.detectMoodFromInput('cyberpunk robot future'), 'scifi');
  assert.equal(appMod.detectMoodFromInput('cowboy bebop'), null);
});
