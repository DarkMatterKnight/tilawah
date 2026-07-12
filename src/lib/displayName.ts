import type { Reciter, Moshaf, Surah } from '@/types'

interface Nameable {
  name: string
  arabicName?: string
}

function localizedName(entity: Nameable | null | undefined, lang: string): string {
  if (!entity) return ''
  return lang === 'ar' && entity.arabicName ? entity.arabicName : entity.name
}

/**
 * Reciter name in the active UI language. Falls back to the English/transliterated
 * name when no Arabic name is available for that reciter.
 */
export function reciterDisplayName(
  reciter: Pick<Reciter, 'name' | 'arabicName'> | null | undefined,
  lang: string,
): string {
  return localizedName(reciter, lang)
}

/** Narration/rewaya label in the active UI language (e.g. "حفص عن عاصم" vs "Hafs A'n Assem"). */
export function moshafDisplayName(
  moshaf: Pick<Moshaf, 'name' | 'arabicName'> | null | undefined,
  lang: string,
): string {
  return localizedName(moshaf, lang)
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
