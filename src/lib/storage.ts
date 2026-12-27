import { createJSONStorage } from 'zustand/middleware'

// Keys keep their original "sama:" prefix so listeners' data survives the rebuild.
const PREFIX = 'sama:v1:'

interface Envelope<T> {
  v: 'v1'
  expires: number | null
  data: T
}

export function read<T>(key: string, allowExpired = false): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (!raw) return null
    const env = JSON.parse(raw) as Envelope<T>
    if (!allowExpired && env.expires !== null && Date.now() > env.expires) return null
    return env.data
  } catch {
    return null
  }
}

export function write<T>(key: string, data: T, ttlMs?: number): void {
  try {
    const env: Envelope<T> = { v: 'v1', expires: ttlMs ? Date.now() + ttlMs : null, data }
    localStorage.setItem(PREFIX + key, JSON.stringify(env))
  } catch {
    // Private mode or a full disk: the app works without saved state.
  }
}

/**
 * What the listener chose or saved. A blocked, full or damaged store must never
 * stop the app: reading gives nothing, writing is skipped.
 */
export const saved = createJSONStorage<unknown>(() => ({
  getItem: (key) => {
    try {
      const raw = localStorage.getItem(key)
      const data: unknown = raw && JSON.parse(raw)
      return data && typeof data === 'object' && !Array.isArray(data) ? raw : null
    } catch {
      return null
    }
  },
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Full: verse times can be fetched again, so they make way.
      try {
        for (const k of Object.keys(localStorage)) if (k.startsWith(`${PREFIX}verse-times:`)) localStorage.removeItem(k)
        localStorage.setItem(key, value)
      } catch {
        /* not saved this time */
      }
    }
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key)
    } catch {
      /* storage unavailable */
    }
  },
}))

// ── checking what was read ─────────────────────────────────────────────────

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const whole = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max
export const within = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
/** Each valid number once; anything else is dropped. */
export const numbers = (v: unknown, min: number, max: number): number[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is number => whole(x, min, max)))] : []

/** Frees space held by caches the previous version filled and no longer needs. */
export function dropLegacyCaches(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (/^sama:v1:(quran|surah|text|curated|reciters|timing|onboarding)\b/.test(key)) localStorage.removeItem(key)
    }
  } catch {
    /* storage unavailable */
  }
}
