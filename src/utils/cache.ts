const VENUE_CACHE_KEY = 'istanbul-venue-map::venues';
const VENUE_CACHE_TIMESTAMP_KEY = 'istanbul-venue-map::venues::timestamp';
const DEFAULT_TTL = 1000 * 60 * 60; // 1 hour

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

function safeRead<T>(key: string): CacheEntry<T> | null {
  if (typeof window === 'undefined') return null;

  try {
    const rawValue = window.localStorage.getItem(key);
    if (!rawValue) return null;
    return JSON.parse(rawValue) as CacheEntry<T>;
  } catch (error) {
    console.warn('[cache] Failed to parse cache entry', error);
    window.localStorage.removeItem(key);
    return null;
  }
}

function safeWrite<T>(key: string, value: CacheEntry<T>) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('[cache] Failed to write cache entry', error);
  }
}

export function getCachedVenues<T>(ttl = DEFAULT_TTL): T | null {
  const entry = safeRead<T>(VENUE_CACHE_KEY);
  if (!entry) return null;

  const age = Date.now() - entry.timestamp;
  if (age > ttl) {
    window.localStorage.removeItem(VENUE_CACHE_KEY);
    return null;
  }

  return entry.data;
}

export function setCachedVenues<T>(data: T) {
  safeWrite(VENUE_CACHE_KEY, { data, timestamp: Date.now() });
}

export function clearCachedVenues() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(VENUE_CACHE_KEY);
  window.localStorage.removeItem(VENUE_CACHE_TIMESTAMP_KEY);
}