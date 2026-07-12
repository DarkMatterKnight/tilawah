// ──────────────────────────────────────────────────────────────────────────
// Core domain types for Tilawah
// ──────────────────────────────────────────────────────────────────────────

export type RevelationType = 'Meccan' | 'Medinan'

/** A surah (chapter) — hardcoded metadata that never changes. */
export interface Surah {
  number: number // 1..114
  nameArabic: string // e.g. الفاتحة
  nameEnglish: string // e.g. The Opening
  nameTransliteration: string // e.g. Al-Fatihah
  ayahCount: number
  revelationType: RevelationType
  juzStart: number // the juz this surah begins in
}

/** A single "moshaf" (recitation set) belonging to a reciter on mp3quran.net. */
export interface Moshaf {
  id: number
  name: string // narration / rewaya label, e.g. "Hafs A'n Assem"
  arabicName?: string // best-effort Arabic label when available, e.g. "حفص عن عاصم"
  server: string // base URL ending with "/"
  surahTotal: number
  moshafType: number
  /** Set of available surah numbers (parsed from the API's comma string). */
  surahList: number[]
}

/** A reciter aggregated from the mp3quran.net v3 API. */
export interface Reciter {
  id: number
  name: string // English / transliterated name
  arabicName?: string // best-effort Arabic name when available
  letter?: string
  moshaf: Moshaf[]
  /** Optional curated display extras (from FEATURED_RECITERS). */
  country?: string
  flag?: string
  /** Set only for synthetic reciters sourced from QUL instead of mp3quran (see curatedRecitations.ts). */
  curatedSlug?: string
}

/** A single ayah (verse) with optional translation. */
export interface Ayah {
  number: number // global ayah number across the whole Quran
  numberInSurah: number
  text: string // Arabic (Uthmani)
  translation?: string // e.g. Sahih International English
  juz: number
}

/** A normalized AlQuran.cloud edition payload for one surah. */
export interface SurahText {
  number: number
  ayahs: Ayah[]
  /** true when a Bismillah is rendered above the ayahs (all but 1 & 9). */
  hasBismillah: boolean
}

export type RepeatMode = 'none' | 'one' | 'all'

/** Full-surah playback (mp3quran) vs ayah-by-ayah (everyayah). */
export type PlaybackMode = 'surah' | 'ayah'

export type PlaybackRate = 0.75 | 1 | 1.25 | 1.5

export interface ContinueListeningEntry {
  surahNumber: number
  reciterId: number
  moshafId: number
  position: number // seconds
  ts: number // epoch ms
}

export type ToastVariant = 'info' | 'success' | 'error'

export interface Toast {
  id: string
  message: string
  variant: ToastVariant
}

export type UILanguage = 'en' | 'ar'

export interface PrayerTimes {
  city: string
  timings: Record<string, string>
}
