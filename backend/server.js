// backend/server.js
// AniMatch Backend — HTTP server entry point

import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config();

const PORT = process.env.PORT || 5000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`AniMatch backend v3.0.0 running on port ${PORT}`);
});
