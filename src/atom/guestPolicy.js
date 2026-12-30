// Pure guest-access policy: caps, cache keys, session and cache expiry.
// No platform imports, so it is unit-testable and reusable outside Base44.
export const SESSION_HOURS = 12;
export const GUEST_PER_SESSION = 8;
export const USER_PER_DAY = 25;
export const DAILY_TOTAL = 300;
export const CACHE_DAYS = 30;

export const dayKey = (now = new Date()) => now.toISOString().slice(0, 10);

// Cache keys carry the rulebook version, so an old answer can never be served for V1.24.
export const CACHE_VERSION = "1.24";

export function cacheKey(question, language, version = CACHE_VERSION) {
  const normalized = String(question || "").toLowerCase().replace(/\s+/g, " ").trim();
  let hash = 5381;
  for (let i = 0; i < normalized.length; i++) hash = ((hash * 33) ^ normalized.charCodeAt(i)) >>> 0;
  return `${version}:${language}:${normalized.length}:${hash.toString(36)}`;
}

export const sessionExpiry = (now = new Date()) =>
  new Date(now.getTime() + SESSION_HOURS * 3600 * 1000).toISOString();

export const sessionValid = (row, now = new Date()) =>
  Boolean(row?.sid) && new Date(row.expires).getTime() > now.getTime();

export const cacheFresh = (row, now = new Date()) =>
  Boolean(row?.answer) && now.getTime() - new Date(row.created_date).getTime() < CACHE_DAYS * 86400 * 1000;