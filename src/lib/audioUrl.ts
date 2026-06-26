import type { Moshaf } from '@/types'
import { pad3 } from './arabic'
import { everyayahUrl } from './api/everyayah'

/**
 * Full-surah MP3 URL (mp3quran.net). `server` already ends with "/".
 * e.g. https://server11.mp3quran.net/yasser/001.mp3
 */
export function surahAudioUrl(moshaf: Moshaf, surahNumber: number): string {
  const base = moshaf.server.endsWith('/') ? moshaf.server : `${moshaf.server}/`
  return `${base}${pad3(surahNumber)}.mp3`
}

/** Ayah-by-ayah MP3 URL (everyayah.com) for verse-by-verse mode. */
export function ayahAudioUrl(folder: string, surahNumber: number, ayahNumber: number): string {
  return everyayahUrl(folder, surahNumber, ayahNumber)
}

/** Derive a download-friendly filename for a surah MP3. */
export function downloadFilename(reciterName: string, surahTransliteration: string): string {
  const safe = (s: string) => s.replace(/[^\w؀-ۿ-]+/g, '_').replace(/_+/g, '_')
  return `${safe(reciterName)}-${safe(surahTransliteration)}.mp3`
}
