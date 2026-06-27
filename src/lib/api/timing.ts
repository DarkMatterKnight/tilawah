import { cacheGet, cacheSet, TTL } from '../cache'

export interface AyahTiming {
  ayah: number
  time: number // seconds — start of the ayah within the full-surah file
}

// Same host as the (working) reciters endpoint to keep CORS behaviour consistent.
const BASE = 'https://www.mp3quran.net/api/v3/ayat_timing'

interface RawTiming {
  ayah?: number | string
  time?: number | string
  start_time?: number | string
}

/** Pull the timing array out of whatever envelope the API returns. */
function extractArray(raw: unknown): RawTiming[] {
  if (Array.isArray(raw)) return raw as RawTiming[]
  if (raw && typeof raw === 'object') {
    const o = raw as Record<string, unknown>
    for (const k of ['ayat_timing', 'data', 'timing', 'ayahs']) {
      if (Array.isArray(o[k])) return o[k] as RawTiming[]
    }
  }
  return []
}

/**
 * Per-ayah start times for a reciter's continuous full-surah recording, from
 * mp3quran's ayat_timing API. Enables highlighting the current ayah as the
 * single audio file plays. Returns null when timing isn't available for the
 * recitation (cached negatively to avoid refetch storms). Cached indefinitely
 * on success (timing is immutable).
 */
export async function getAyahTimings(surah: number, moshafId: number): Promise<AyahTiming[] | null> {
  const key = `timing:${moshafId}:${surah}`
  const cached = cacheGet<AyahTiming[]>(key)
  if (cached) return cached.length ? cached : null

  try {
    const res = await fetch(`${BASE}?surah=${surah}&read=${moshafId}`)
    if (!res.ok) throw new Error(`timing ${res.status}`)
    const arr = extractArray(await res.json())

    // dedupe by ayah (keep the earliest time), drop the ayah:0 lead-in
    const byAyah = new Map<number, number>()
    for (const r of arr) {
      const ayah = Number(r.ayah)
      const ms = Number(r.time ?? r.start_time)
      if (!Number.isFinite(ayah) || !Number.isFinite(ms) || ayah < 1 || ms < 0) continue
      const sec = ms / 1000
      if (!byAyah.has(ayah) || sec < (byAyah.get(ayah) as number)) byAyah.set(ayah, sec)
    }
    const timings: AyahTiming[] = [...byAyah.entries()]
      .map(([ayah, time]) => ({ ayah, time }))
      .sort((a, b) => a.time - b.time)

    if (timings.length === 0) throw new Error('timing: empty')
    cacheSet(key, timings) // immutable
    return timings
  } catch {
    cacheSet(key, [], TTL.WEEK) // negative cache
    return null
  }
}

/** The ayah number whose window contains `t` seconds (binary search). */
export function ayahAtTime(timings: AyahTiming[], t: number): number {
  let lo = 0
  let hi = timings.length - 1
  let ans = timings[0]?.ayah ?? 1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (timings[mid].time <= t) {
      ans = timings[mid].ayah
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return ans
}
