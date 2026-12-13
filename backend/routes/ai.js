// backend/routes/ai.js
// AI-powered Vibe Oracle & Recommendation endpoints

import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  sanitizeAnimeName,
  validateAnimeName,
  sanitizeVibeQuery,
  validateVibeQuery,
} from '../utils/validators.js';
import { callGroqJSON } from '../utils/groqClient.js';

export function createAiRouter({ cache, fetchImpl = globalThis.fetch, getApiKey = () => process.env.GROQ_API_KEY } = {}) {
  const router = express.Router();

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many AI requests — please wait a moment.' },
  });

  // ── HEALTH & STATUS ──
  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'AniMatch Backend',
      aiConfigured: Boolean(getApiKey()),
      uptimeSec: Math.round(process.uptime()),
      cache: cache ? cache.stats() : null,
    });
  });

  // ── NATURAL LANGUAGE VIBE ORACLE ──
  // GET /api/vibe?q=sad cyberpunk rain at 3am
  router.get('/vibe', aiLimiter, async (req, res) => {
    const sanitized = sanitizeVibeQuery(req.query.q || '');
    const err = validateVibeQuery(sanitized);
    if (err) return res.status(400).json({ error: err });

    const cacheKey = `vibe:${sanitized.toLowerCase()}`;
    if (cache) {
      const cached = cache.get(cacheKey);
      if (cached) return res.status(200).json({ source: 'cache', data: cached });
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      return res.status(503).json({ error: 'AI vibe oracle not configured on server' });
    }

    const prompt = `
You are an anime discovery oracle. Translate this user vibe/request into anime recommendations and genres:
"${sanitized}"

Return ONLY a JSON object (no markdown) in this exact format:
{
  "moodLabel": "SHORT 2-3 WORD UPPERCASE LABEL",
  "genres": ["Psychological", "Sci-Fi"],
  "recommendations": [
    { "title": "Official Anime Title", "reason": "One punchy sentence under 16 words why it fits" }
  ]
}

Rules:
- Use valid AniList genre names only: Action, Adventure, Comedy, Drama, Fantasy, Horror, Mystery, Psychological, Romance, Sci-Fi, Slice of Life, Sports, Supernatural, Thriller, Mecha.
- Provide 1 to 3 genres.
- Provide 4 to 6 specific, accurate anime titles in "recommendations".
- Return ONLY JSON.
`.trim();

    const aiResult = await callGroqJSON({
      apiKey,
      prompt,
      temperature: 0.3,
      maxTokens: 900,
      fetchImpl,
    });

    if (!aiResult || !Array.isArray(aiResult.parsed?.recommendations)) {
      return res.status(502).json({ error: 'AI vibe service returned invalid data' });
    }

    const payload = {
      moodLabel: String(aiResult.parsed.moodLabel || 'AI VIBE MATCH').slice(0, 40).toUpperCase(),
      genres: Array.isArray(aiResult.parsed.genres)
        ? aiResult.parsed.genres.map(g => String(g).trim()).filter(Boolean).slice(0, 3)
        : [],
      recommendations: aiResult.parsed.recommendations
        .filter(r => r && r.title)
        .slice(0, 6)
        .map(r => ({
          title: String(r.title).trim().slice(0, 120),
          reason: String(r.reason || '').trim().slice(0, 160),
        })),
    };

    if (cache) cache.set(cacheKey, payload);
    return res.status(200).json({ source: 'ai', model: aiResult.model, data: payload });
  });

  // ── SIMILAR ANIME RECOMMENDER ──
  // GET /api/recommend?anime=Steins;Gate
  router.get('/recommend', aiLimiter, async (req, res) => {
    const sanitized = sanitizeAnimeName(req.query.anime || '');
    const err = validateAnimeName(sanitized);
    if (err) return res.status(400).json({ error: err });

    const cacheKey = `rec:${sanitized.toLowerCase()}`;
    if (cache) {
      const cached = cache.get(cacheKey);
      if (cached) return res.status(200).json({ source: 'cache', data: cached });
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      return res.status(503).json({ error: 'AI recommendation service not configured on server' });
    }

    const prompt = `
You are an anime recommendation expert. A user loved "${sanitized}".
Suggest 5 similar anime they will love. Return ONLY a JSON object (no markdown):
{
  "seed": "${sanitized}",
  "recommendations": [
    { "title": "Official Anime Title", "reason": "Short reason under 16 words connecting it to ${sanitized}" }
  ]
}
Rules:
- Do not include "${sanitized}" itself.
- Return 5 distinct, well-matched anime.
- Return ONLY JSON.
`.trim();

    const aiResult = await callGroqJSON({
      apiKey,
      prompt,
      temperature: 0.3,
      maxTokens: 700,
      fetchImpl,
    });

    if (!aiResult || !Array.isArray(aiResult.parsed?.recommendations)) {
      return res.status(502).json({ error: 'AI recommendation service returned invalid data' });
    }

    const payload = {
      seed: sanitized,
      recommendations: aiResult.parsed.recommendations
        .filter(r => r && r.title)
        .slice(0, 5)
        .map(r => ({
          title: String(r.title).trim().slice(0, 120),
          reason: String(r.reason || '').trim().slice(0, 160),
        })),
    };

    if (cache) cache.set(cacheKey, payload);
    return res.status(200).json({ source: 'ai', model: aiResult.model, data: payload });
  });

  return router;
}
