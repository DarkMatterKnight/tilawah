import { cacheGet, cacheSet } from '../cache'
import type { AyahTiming } from './timing'

/**
 * Reciters sourced from Tarteel's QUL (Quranic Universal Library) instead of
 * mp3quran.net — either because they aren't on mp3quran at all (Alafasy), or
 * because mp3quran has no exact timing for them (Maher Al-Muaiqly). Static
 * per-surah data prepared once by scripts/prep-curated-recitations.mjs and
 * shipped under public/data/curated/.
 */
export interface CuratedReciter {
  slug: string
  name: string
  arabicName: string
  /** Set when this data enriches an existing mp3quran reciter (matched by id) instead of adding a new one. */
  enrichesReciterId?: number
}

export const CURATED_RECITERS: CuratedReciter[] = [
  // Not on mp3quran.net at all — added as a new, first-class reciter.
  { slug: 'alafasy', name: 'Mishary Rashid Alafasy', arabicName: 'مشاري راشد العفاسي' },
  // Already reciter id 102 on mp3quran, which has no exact ayat_timing for
  // him — this just gives his existing entry exact continuous-file sync.
  { slug: 'maher-al-muaiqly', name: 'Maher Al-Muaiqly', arabicName: 'ماهر المعيقلي', enrichesReciterId: 102 },
]

/** Stable negative ids for synthetic (non-mp3quran) reciters — never collide with real ids. */
export const CURATED_SYNTHETIC_IDS: Record<string, number> = {
  alafasy: -1001,
}

interface CuratedSurah {
  audioUrl: string
  timings: AyahTiming[]
}

async function getCuratedSurah(slug: string, surah: number): Promise<CuratedSurah | null> {
  const key = `curated:${slug}:${surah}`
  const cached = cacheGet<CuratedSurah>(key)
  if (cached) return cached
  try {
    const res = await fetch(`/data/curated/${slug}/${surah}.json`)
    if (!res.ok) throw new Error(`curated ${res.status}`)
    const data = (await res.json()) as CuratedSurah
    cacheSet(key, data) // immutable — same reasoning as getAyahTimings
    return data
  } catch {
    return null
  }
}

export async function getCuratedAudioUrl(slug: string, surah: number): Promise<string | null> {
  return (await getCuratedSurah(slug, surah))?.audioUrl ?? null
}

export async function getCuratedTiming(slug: string, surah: number): Promise<AyahTiming[] | null> {
  return (await getCuratedSurah(slug, surah))?.timings ?? null
}
