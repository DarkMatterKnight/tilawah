import type { Reciter, Surah } from '@/types'

/**
 * Reciter name in the active UI language. Falls back to the English/transliterated
 * name when no Arabic name is available for that reciter.
 */
export function reciterDisplayName(
  reciter: Pick<Reciter, 'name' | 'arabicName'> | null | undefined,
  lang: string,
): string {
  if (!reciter) return ''
  return lang === 'ar' && reciter.arabicName ? reciter.arabicName : reciter.name
}

/**
 * Surah subtitle line (romanization + meaning). In Arabic mode the English gloss
 * is dropped so the chrome reads as Arabic; the big title stays the Arabic script.
 */
export function surahSubtitle(surah: Surah, lang: string): string {
  return lang === 'ar'
    ? surah.nameTransliteration
    : `${surah.nameTransliteration} · ${surah.nameEnglish}`
}
