// tests/backend.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { TTLCache } from '../backend/utils/cache.js';
import {
  sanitizeAnimeName,
  validateAnimeName,
  sanitizeVibeQuery,
  validateVibeQuery,
  normalizeFillerPayload,
} from '../backend/utils/validators.js';
import { createApp, isOriginAllowed } from '../backend/app.js';

function startTestServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${addr.port}`,
      });
    });
  });
}

test('TTLCache stores, retrieves, expires, and evicts LRU entries', async () => {
  const cache = new TTLCache({ ttlMs: 80, maxEntries: 2 });
  cache.set('a', 1);
  cache.set('b', 2);
  assert.equal(cache.get('a'), 1); // refreshes 'a'
  cache.set('c', 3); // should evict 'b'
  assert.equal(cache.get('b'), null);
  assert.equal(cache.get('a'), 1);
  assert.equal(cache.get('c'), 3);

  await new Promise(r => setTimeout(r, 110));
  assert.equal(cache.get('a'), null);
  assert.equal(cache.stats().size, 0);
});

test('Input sanitization and validation', () => {
  assert.equal(sanitizeAnimeName('  One Piece<script>  '), 'One Piecescript');
  assert.equal(sanitizeAnimeName('Steins;Gate: 0!'), 'SteinsGate: 0!');
  assert.ok(validateAnimeName(''));
  assert.ok(validateAnimeName('a'));
  assert.ok(validateAnimeName('---'));
  assert.equal(validateAnimeName('Naruto'), null);

  assert.equal(sanitizeVibeQuery('  sad cyberpunk 3am!! '), 'sad cyberpunk 3am!!');
  assert.ok(validateVibeQuery('ab'));
  assert.equal(validateVibeQuery('dark psychological'), null);
});

test('normalizeFillerPayload clamps numbers and computes canon/percent accurately', () => {
  const res = normalizeFillerPayload({
    title: 'Bleach',
    totalEpisodes: 366,
    fillerEpisodes: 163,
    fillerRanges: ['EP 33', 'EP 64-109'],
    mixedRanges: ['EP 145'],
    advice: 'Skip filler arcs for tight pacing.',
  }, 'bleach');

  assert.equal(res.title, 'Bleach');
  assert.equal(res.totalEpisodes, 366);
  assert.equal(res.fillerEpisodes, 163);
  assert.equal(res.canonEpisodes, 203);
  assert.equal(res.fillerPercent, 45);
  assert.equal(res.fillerRanges.length, 2);

  // Over-reported filler episodes should clamp to totalEpisodes
  const clamped = normalizeFillerPayload({ totalEpisodes: 12, fillerEpisodes: 99 }, 'Test');
  assert.equal(clamped.fillerEpisodes, 12);
  assert.equal(clamped.canonEpisodes, 0);
  assert.equal(clamped.fillerPercent, 100);
});

test('CORS origin allowlist permits localhost & production and blocks unknown origins', () => {
  assert.equal(isOriginAllowed(undefined), true);
  assert.equal(isOriginAllowed('http://localhost:3000'), true);
  assert.equal(isOriginAllowed('http://127.0.0.1:8080'), true);
  assert.equal(isOriginAllowed('https://animatch-hazel.vercel.app'), true);
  assert.equal(isOriginAllowed('https://evil.example.com'), false);
});

test('Express app routes: health, 404, CORS 403, filler-check cache + model failover, vibe, recommend', async () => {
  let groqCalls = 0;
  const mockFetch = async (_url, opts) => {
    groqCalls++;
    const body = JSON.parse(opts.body);

    // Simulate first model failing on filler-check, second model succeeding
    if (body.model === 'groq/compound-mini' && body.messages[0].content.includes('filler-episode')) {
      return { ok: false, status: 503, text: async () => 'overloaded' };
    }

    if (body.messages[0].content.includes('filler-episode')) {
      return {
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                title: 'Black Clover',
                totalEpisodes: 170,
                fillerEpisodes: 18,
                canonEpisodes: 152,
                fillerPercent: 11,
                fillerRanges: ['EP 130-157'],
                mixedRanges: [],
                advice: 'Skip episodes 130-157.',
              }),
            },
          }],
        }),
      };
    }

    if (body.messages[0].content.includes('discovery oracle')) {
      return {
        ok: true,
        json: async () => ({
          choices: [{
            message: {
              content: JSON.stringify({
                moodLabel: 'NEON NOIR',
                genres: ['Sci-Fi', 'Psychological'],
                recommendations: [
                  { title: 'Psycho-Pass', reason: 'Dystopian cyberpunk crime thriller.' },
                  { title: 'Ergo Proxy', reason: 'Bleak philosophical sci-fi mystery.' },
                ],
              }),
            },
          }],
        }),
      };
    }

    return {
      ok: true,
      json: async () => ({
        choices: [{
          message: {
            content: JSON.stringify({
              seed: 'Steins;Gate',
              recommendations: [
                { title: 'Erased', reason: 'Emotional time-loop thriller.' },
              ],
            }),
          },
        }],
      }),
    };
  };

  const cache = new TTLCache({ ttlMs: 60_000, maxEntries: 50 });
  const app = createApp({
    cache,
    fetchImpl: mockFetch,
    getApiKey: () => 'test-key-123',
    enableRateLimit: false,
  });

  const { server, baseUrl } = await startTestServer(app);

  try {
    // 1. Root & /api/health
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    const rootJson = await rootRes.json();
    assert.equal(rootJson.status, 'ok');
    assert.equal(rootRes.headers.get('x-content-type-options'), 'nosniff');

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = await healthRes.json();
    assert.equal(healthJson.aiConfigured, true);

    // 2. Invalid input -> 400
    const badRes = await fetch(`${baseUrl}/api/filler-check?anime=a`);
    assert.equal(badRes.status, 400);

    // 3. Filler check with model failover (mini -> compound)
    const fillerRes1 = await fetch(`${baseUrl}/api/filler-check?anime=Black%20Clover`);
    assert.equal(fillerRes1.status, 200);
    const fillerJson1 = await fillerRes1.json();
    assert.equal(fillerJson1.source, 'ai');
    assert.equal(fillerJson1.model, 'groq/compound');
    assert.equal(fillerJson1.data.totalEpisodes, 170);
    assert.equal(groqCalls, 2);

    // 4. Repeated filler check -> cache hit (0 new Groq calls)
    const fillerRes2 = await fetch(`${baseUrl}/api/filler-check?anime=black%20clover`);
    assert.equal(fillerRes2.status, 200);
    const fillerJson2 = await fillerRes2.json();
    assert.equal(fillerJson2.source, 'cache');
    assert.equal(groqCalls, 2);

    // 5. Vibe Oracle endpoint
    const vibeRes = await fetch(`${baseUrl}/api/vibe?q=dark%20cyberpunk%20city`);
    assert.equal(vibeRes.status, 200);
    const vibeJson = await vibeRes.json();
    assert.equal(vibeJson.data.moodLabel, 'NEON NOIR');
    assert.equal(vibeJson.data.recommendations.length, 2);

    // 6. Recommend endpoint
    const recRes = await fetch(`${baseUrl}/api/recommend?anime=SteinsGate`);
    assert.equal(recRes.status, 200);
    const recJson = await recRes.json();
    assert.equal(recJson.data.recommendations[0].title, 'Erased');

    // 7. Blocked CORS origin -> 403
    const corsRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://malicious.example.org' },
    });
    assert.equal(corsRes.status, 403);

    // 8. Unknown route -> 404
    const notFoundRes = await fetch(`${baseUrl}/api/unknown`);
    assert.equal(notFoundRes.status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
