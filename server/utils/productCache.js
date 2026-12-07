/**
 * Bounded in-memory TTL cache for public catalog read endpoints.
 * Private, admin, auth, and enquiry routes must never use this cache.
 */
const MAX_ENTRIES = 250;
const cache = new Map();

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;

  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }

  // Refresh LRU insertion order
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function setCached(key, value, ttlMs = 60_000) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) {
      cache.delete(oldestKey);
    }
  }

  cache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

function invalidateCatalogCache() {
  cache.clear();
}

function getCacheSize() {
  return cache.size;
}

module.exports = {
  getCached,
  setCached,
  invalidateCatalogCache,
  getCacheSize,
};
