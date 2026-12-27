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
