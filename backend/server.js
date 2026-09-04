// server.js
// AniMatch Backend — Express server
// Single responsibility: securely proxy AI-powered filler-episode lookups via Groq.

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import fillerRoutes from './routes/filler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// ── CORS ──
// Only allow requests from known frontend origins
const ALLOWED_ORIGINS = [
  'https://animatch-hazel.vercel.app',
  'http://localhost:3000',
  'http://localhost:5000',
  'http://localhost:5500',
  'http://127.0.0.1:5500',
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (curl, server-to-server) or any localhost/127.0.0.1 in development
    if (!origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    if (ALLOWED_ORIGINS.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS: Origin "${origin}" is not allowed`));
  },
  methods: ['GET'],
  allowedHeaders: ['Content-Type'],
}));

app.use(express.json());

// ── GLOBAL RATE LIMIT ──
// 60 requests per IP per 15 minutes across all routes
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests — please slow down and try again later.' },
});
app.use(globalLimiter);

// ── HEALTH CHECK ──
app.get('/', (req, res) => {
  res.json({
    status: 'ok',
    service: 'AniMatch Backend',
    message: 'Server is running. See /api/filler-check?anime=NAME',
  });
});

// ── ROUTES ──
app.use('/api', fillerRoutes);

// ── 404 HANDLER ──
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── GLOBAL ERROR HANDLER ──
app.use((err, req, res, next) => {
  if (err.message && err.message.startsWith('CORS:')) {
    return res.status(403).json({ error: err.message });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`AniMatch backend running on port ${PORT}`);
});