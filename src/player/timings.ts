import { getSurah } from '@/data/surahs'
import type { Narration } from '@/lib/reciters'
import { read, write } from '@/lib/storage'

/** Start of each verse in seconds; index 0 is verse 1. */
export type Timings = number[]

/**
 * Surahs in which every reading breaks the verses at the same places, so the
 * Hafs numbering holds for Warsh, Qalun and the rest. The other surahs differ
 * between readings and are not followed for them.
 */
const SAME_IN_ALL_READINGS = new Set([
  12, 15, 16, 25, 33, 48, 49, 50, 51, 54, 59, 60, 61, 62, 63, 64, 68, 76, 77, 81, 82, 83, 85, 87, 88, 90, 92, 93, 94, 95,
  100, 102, 104, 105, 108, 109, 110, 111, 113,
])

const memory = new Map<string, Promise<Timings | null>>()

interface RawTiming {
  ayah: number
  start_time: number
}

async function fetchTimings(narration: Narration, surah: number): Promise<Timings | null> {
  const key = `verse-times:${narration.id}:${surah}`
  const saved = read<Timings>(key)
  if (saved) return saved

  const res = await fetch(`https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${narration.id}`)
  if (!res.ok) throw new Error(`Timings: ${res.status}`)
  const raw = (await res.json()) as RawTiming[]
  if (!Array.isArray(raw)) return null

  // Entry 0 is the opening basmala. Accept the rest only if it is exactly
  // verses 1..n in order: anything else would highlight the wrong verse.
  const verses = raw.filter((t) => t.ayah > 0).sort((a, b) => a.ayah - b.ayah)
  const count = getSurah(surah)!.ayahCount
  const complete =
    verses.length === count &&
    verses.every((t, i) => t.ayah === i + 1 && Number.isFinite(t.start_time) && (i === 0 || t.start_time > verses[i - 1].start_time))
  if (!complete) return null

  const times = verses.map((t) => t.start_time / 1000)
  write(key, times, 90 * 86_400_000)
  return times
}

/** Exact verse times for a recording, or null when it cannot be followed. */
export function getTimings(narration: Narration, surah: number): Promise<Timings | null> {
  if (!narration.hafsNumbering && !SAME_IN_ALL_READINGS.has(surah)) return Promise.resolve(null)
  const key = `${narration.id}:${surah}`
  let pending = memory.get(key)
  if (!pending) {
    pending = fetchTimings(narration, surah).catch(() => {
      memory.delete(key) // a network failure may succeed next time
      return null
    })
    memory.set(key, pending)
  }
  return pending
}

/** Verse being recited at `time`, or 0 before the first verse begins. */
export function ayahAt(times: Timings, time: number): number {
  let lo = 0
  let hi = times.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (times[mid] <= time) lo = mid + 1
    else hi = mid
  }
  return lo
}
