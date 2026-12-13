// backend/routes/filler.js
// GET /api/filler-check?anime=One Piece

import express from 'express';
import rateLimit from 'express-rate-limit';
import { sanitizeAnimeName, validateAnimeName, normalizeFillerPayload } from '../utils/validators.js';
import { callGroqJSON } from '../utils/groqClient.js';

export function createFillerRouter({ cache, fetchImpl = globalThis.fetch, getApiKey = () => process.env.GROQ_API_KEY } = {}) {
  const router = express.Router();

  // ── ROUTE-LEVEL RATE LIMIT ──
  // 15 requests per IP per minute on the AI endpoint
  const fillerLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many filler checks — please wait a moment before trying again.' },
  });

  router.get('/filler-check', fillerLimiter, async (req, res) => {
    const { anime } = req.query;

    const sanitized = sanitizeAnimeName(anime || '');
    const validationError = validateAnimeName(sanitized);
    if (validationError) return res.status(400).json({ error: validationError });

    const cacheKey = `filler:${sanitized.toLowerCase()}`;
    if (cache) {
      const cached = cache.get(cacheKey);
      if (cached) {
        return res.status(200).json({ source: 'cache', data: cached });
      }
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      console.error('GROQ_API_KEY is not set in environment variables');
      return res.status(500).json({ error: 'Server misconfigured — missing API key' });
    }

    const prompt = `
You are an anime filler-episode expert. For the anime "${sanitized}", return ONLY a JSON object
(no markdown, no explanation, no code fences) in EXACTLY this format:

{
  "title": "Official anime title",
  "totalEpisodes": number,
  "fillerEpisodes": number,
  "canonEpisodes": number,
  "fillerPercent": number,
  "fillerRanges": ["EP 26", "EP 97-220"],
  "mixedRanges": ["EP 145 (mixed canon/filler)"],
  "advice": "One short sentence of skip advice based on filler percentage"
}

Rules:
- If you don't have reliable filler data for this anime, set fillerEpisodes to 0 and totalEpisodes to your best known episode count.
- fillerPercent must be a rounded number (no decimals).
- Keep "advice" under 20 words.
- fillerRanges must contain AT MOST 12 entries. Group consecutive ranges.
- mixedRanges must contain AT MOST 5 entries, same grouping rule.
- Return ONLY the JSON object. No other text. Do not truncate.
`.trim();

    const aiResult = await callGroqJSON({
      apiKey,
      prompt,
      temperature: 0.1,
      maxTokens: 1500,
      fetchImpl,
    });

    const normalized = aiResult ? normalizeFillerPayload(aiResult.parsed, sanitized) : null;
    if (!normalized) {
      return res.status(502).json({ error: 'AI service returned invalid or unavailable data' });
    }

    if (cache) {
      cache.set(cacheKey, normalized);
    }

    return res.status(200).json({ source: 'ai', model: aiResult.model, data: normalized });
  });

  return router;
}

export default createFillerRouter();
