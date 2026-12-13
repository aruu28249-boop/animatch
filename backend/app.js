// backend/app.js
// Express application factory for AniMatch Backend (enables isolated testing)

import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { TTLCache } from './utils/cache.js';
import { createFillerRouter } from './routes/filler.js';
import { createAiRouter } from './routes/ai.js';

export const ALLOWED_ORIGINS = [
  'https://animatch-hazel.vercel.app',
  'http://localhost:3000',
  'http://localhost:5000',
  'http://localhost:5500',
  'http://127.0.0.1:5500',
];

export function isOriginAllowed(origin) {
  if (!origin) return true;
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return ALLOWED_ORIGINS.includes(origin);
}

export function createApp({
  cache = new TTLCache({ ttlMs: 60 * 60 * 1000, maxEntries: 300 }),
  fetchImpl = globalThis.fetch,
  getApiKey = () => process.env.GROQ_API_KEY,
  enableRateLimit = true,
} = {}) {
  const app = express();

  // Security headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // CORS
  app.use(cors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) return callback(null, true);
      return callback(new Error(`CORS: Origin "${origin}" is not allowed`));
    },
    methods: ['GET'],
    allowedHeaders: ['Content-Type'],
  }));

  app.use(express.json());

  // Global rate limit (120 req / 15 min per IP)
  if (enableRateLimit) {
    const globalLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 120,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many requests — please slow down and try again later.' },
    });
    app.use(globalLimiter);
  }

  // Root health endpoint
  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      service: 'AniMatch Backend',
      version: '3.0.0',
      endpoints: [
        '/api/health',
        '/api/filler-check?anime=NAME',
        '/api/vibe?q=DESCRIPTION',
        '/api/recommend?anime=NAME',
      ],
    });
  });

  // API routes
  app.use('/api', createFillerRouter({ cache, fetchImpl, getApiKey }));
  app.use('/api', createAiRouter({ cache, fetchImpl, getApiKey }));

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
  });

  // Global error handler
  app.use((err, req, res, next) => {
    if (err.message && err.message.startsWith('CORS:')) {
      return res.status(403).json({ error: err.message });
    }
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
