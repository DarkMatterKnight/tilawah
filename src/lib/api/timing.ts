import { cacheGet, cacheSet, TTL } from '../cache'

export interface AyahTiming {
  ayah: number
  time: number // seconds — start of the ayah within the full-surah file
}

const BASE = 'https://mp3quran.net/api/v3/ayat_timing'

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
    const raw = (await res.json()) as Array<{ ayah?: number | string; time?: number | string }>
    if (!Array.isArray(raw)) throw new Error('timing: bad shape')

    const timings: AyahTiming[] = raw
      .map((r) => ({ ayah: Number(r.ayah), time: Number(r.time) / 1000 }))
      .filter((t) => Number.isFinite(t.ayah) && Number.isFinite(t.time) && t.ayah >= 1 && t.time >= 0)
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
