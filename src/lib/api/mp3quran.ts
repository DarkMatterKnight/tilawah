import type { Reciter, Moshaf } from '@/types'
import { cacheGet, cacheSet, TTL } from '../cache'

const RECITERS_URL = 'https://www.mp3quran.net/api/v3/reciters?language=eng'
const CACHE_KEY = 'reciters:eng'

// Shape of the raw mp3quran.net v3 response.
interface RawMoshaf {
  id: number
  name: string
  server: string
  surah_total: number
  moshaf_type: number
  surah_list: string // comma-separated surah numbers
}
interface RawReciter {
  id: number
  name: string
  letter?: string
  moshaf: RawMoshaf[]
}
interface RawResponse {
  reciters: RawReciter[]
}

function normalize(raw: RawReciter): Reciter {
  const moshaf: Moshaf[] = (raw.moshaf ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    server: m.server,
    surahTotal: m.surah_total,
    moshafType: m.moshaf_type,
    surahList: (m.surah_list ?? '')
      .split(',')
      .map((n) => parseInt(n.trim(), 10))
      .filter((n) => Number.isFinite(n) && n >= 1 && n <= 114),
  }))
  return {
    id: raw.id,
    name: raw.name,
    letter: raw.letter,
    moshaf,
  }
}

/**
 * Fetch and cache the full reciter list (24h TTL). Returns cached data on
 * network failure when available, otherwise rethrows so callers can show an
 * error state.
 */
export async function getReciters(): Promise<Reciter[]> {
  const cached = cacheGet<Reciter[]>(CACHE_KEY)
  if (cached) return cached

  try {
    const res = await fetch(RECITERS_URL)
    if (!res.ok) throw new Error(`mp3quran ${res.status}`)
    const json = (await res.json()) as RawResponse
    const reciters = (json.reciters ?? [])
      .map(normalize)
      .filter((r) => r.moshaf.length > 0)
    if (reciters.length === 0) throw new Error('mp3quran returned no reciters')
    cacheSet(CACHE_KEY, reciters, TTL.DAY)
    return reciters
  } catch (err) {
    // Last-ditch: any stale cache (even expired) is better than nothing.
    const stale = cacheGet<Reciter[]>(CACHE_KEY)
    if (stale) return stale
    throw err
  }
}

/** Pick a reasonable default moshaf for a reciter (the one with most surahs). */
export function defaultMoshaf(reciter: Reciter): Moshaf | undefined {
  if (reciter.moshaf.length === 0) return undefined
  return [...reciter.moshaf].sort((a, b) => b.surahList.length - a.surahList.length)[0]
}
