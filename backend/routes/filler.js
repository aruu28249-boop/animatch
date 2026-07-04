// routes/filler.js
// GET /api/filler-check?anime=One Piece

import express from 'express';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// ── ROUTE-LEVEL RATE LIMIT ──
// 10 requests per IP per minute on the AI endpoint
const fillerLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many filler checks — please wait a moment before trying again.' },
});

// ── INPUT SANITIZATION ──
function sanitizeAnimeName(raw) {
  return raw
    .trim()
    .slice(0, 100)
    .replace(/[^a-zA-Z0-9\s\-:.''()!?]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ── INPUT VALIDATION ──
function validateAnimeName(name) {
  if (!name || name.length === 0) return 'Anime name cannot be empty.';
  if (name.length < 2) return 'Anime name is too short.';
  if (name.length > 100) return 'Anime name is too long (max 100 characters).';
  if (!/[a-zA-Z0-9]/.test(name)) return 'Anime name must contain at least one letter or number.';
  return null;
}

router.get('/filler-check', fillerLimiter, async (req, res) => {
  const { anime } = req.query;

  const sanitized = sanitizeAnimeName(anime || '');
  const validationError = validateAnimeName(sanitized);
  if (validationError) return res.status(400).json({ error: validationError });

  const GROQ_API_KEY = process.env.GROQ_API_KEY;
  if (!GROQ_API_KEY) {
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

  try {
    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-8b-instant',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        max_tokens: 1024,
      }),
    });

    if (!groqResponse.ok) {
      const errText = await groqResponse.text();
      console.error('Groq API error:', errText);
      return res.status(502).json({ error: 'AI service error' });
    }

    const data = await groqResponse.json();
    const rawText = data.choices?.[0]?.message?.content || '';
    const cleaned = rawText.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error('Failed to parse AI response:', cleaned);
      return res.status(502).json({ error: 'AI returned invalid data' });
    }

    if (typeof parsed.totalEpisodes !== 'number') {
      return res.status(502).json({ error: 'AI response missing required fields' });
    }

    return res.status(200).json({ source: 'ai', data: parsed });

  } catch (err) {
    console.error('Filler check error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;