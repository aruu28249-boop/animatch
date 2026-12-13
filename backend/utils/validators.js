// backend/utils/validators.js
// Input sanitization, validation, and AI response normalization helpers

export function sanitizeAnimeName(raw) {
  return String(raw || '')
    .trim()
    .slice(0, 100)
    .replace(/[^a-zA-Z0-9\s\-:.''()!?&/]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateAnimeName(name) {
  if (!name || name.length === 0) return 'Anime name cannot be empty.';
  if (name.length < 2) return 'Anime name is too short.';
  if (name.length > 100) return 'Anime name is too long (max 100 characters).';
  if (!/[a-zA-Z0-9]/.test(name)) return 'Anime name must contain at least one letter or number.';
  return null;
}

export function sanitizeVibeQuery(raw) {
  return String(raw || '')
    .trim()
    .slice(0, 180)
    .replace(/[^a-zA-Z0-9\s\-:,.''()!?/]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function validateVibeQuery(query) {
  if (!query || query.length === 0) return 'Vibe query cannot be empty.';
  if (query.length < 3) return 'Vibe query is too short.';
  if (query.length > 180) return 'Vibe query is too long (max 180 characters).';
  if (!/[a-zA-Z0-9]/.test(query)) return 'Vibe query must contain letters or numbers.';
  return null;
}

/**
 * Normalize and validate AI filler JSON so numbers and ranges stay consistent.
 */
export function normalizeFillerPayload(rawObj, fallbackTitle) {
  if (!rawObj || typeof rawObj !== 'object') return null;

  const totalRaw = Number(rawObj.totalEpisodes);
  if (!Number.isFinite(totalRaw) || totalRaw < 0) return null;

  const totalEpisodes = Math.round(totalRaw);
  let fillerEpisodes = Math.max(0, Math.round(Number(rawObj.fillerEpisodes) || 0));
  if (totalEpisodes > 0 && fillerEpisodes > totalEpisodes) {
    fillerEpisodes = totalEpisodes;
  }

  const canonEpisodes = Math.max(0, totalEpisodes - fillerEpisodes);
  const fillerPercent = totalEpisodes > 0
    ? Math.round((fillerEpisodes / totalEpisodes) * 100)
    : 0;

  const cleanRangeList = (arr, limit) => {
    if (!Array.isArray(arr)) return [];
    return arr
      .map(item => String(item || '').trim().slice(0, 40))
      .filter(Boolean)
      .slice(0, limit);
  };

  const title = String(rawObj.title || fallbackTitle || 'Unknown Anime')
    .trim()
    .slice(0, 120);

  const advice = String(rawObj.advice || '').trim().slice(0, 220);

  return {
    title,
    totalEpisodes,
    fillerEpisodes,
    canonEpisodes,
    fillerPercent,
    fillerRanges: cleanRangeList(rawObj.fillerRanges, 12),
    mixedRanges: cleanRangeList(rawObj.mixedRanges, 5),
    advice: advice || (fillerPercent === 0
      ? 'Clean watch — no fillers detected.'
      : `Skip the marked ${fillerEpisodes} filler episodes for tight pacing.`),
  };
}
