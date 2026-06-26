// localStorage cache with TTL + version key. Safe against quota/parse errors.

const VERSION = 'v1'
const PREFIX = `sama:${VERSION}:`

interface Envelope<T> {
  v: string
  expires: number | null // epoch ms, or null = never expires
  data: T
}

export function cacheGet<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return null
    const env = JSON.parse(raw) as Envelope<T>
    if (env.v !== VERSION) {
      localStorage.removeItem(PREFIX + key)
      return null
    }
    if (env.expires !== null && Date.now() > env.expires) {
      localStorage.removeItem(PREFIX + key)
      return null
    }
    return env.data
  } catch {
    return null
  }
}

/** Store a value. `ttlMs` omitted/undefined → never expires. */
export function cacheSet<T>(key: string, data: T, ttlMs?: number): void {
  try {
    const env: Envelope<T> = {
      v: VERSION,
      expires: ttlMs == null ? null : Date.now() + ttlMs,
      data,
    }
    localStorage.setItem(PREFIX + key, JSON.stringify(env))
  } catch {
    // Quota exceeded or storage disabled — fail silently; the network path
    // remains the source of truth.
  }
}

export function cacheRemove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignore */
  }
}

export const TTL = {
  DAY: 24 * 60 * 60 * 1000,
  WEEK: 7 * 24 * 60 * 60 * 1000,
  HOUR: 60 * 60 * 1000,
} as const
