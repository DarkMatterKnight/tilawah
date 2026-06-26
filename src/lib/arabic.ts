// Arabic text + numeral helpers.

const ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

/** Convert a number to Arabic-Indic numerals (decorative use only). */
export function toArabicIndic(n: number): string {
  return String(n)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? ARABIC_INDIC[Number(ch)] : ch))
    .join('')
}

/** Zero-pad to 3 digits, e.g. 1 → "001". */
export function pad3(n: number): string {
  return String(n).padStart(3, '0')
}

/**
 * Surahs that do NOT get a standalone Bismillah header:
 *  - 1 (Al-Fatihah): the Bismillah is its first ayah
 *  - 9 (At-Tawbah): begins without a Bismillah by tradition
 */
export function isSpecialSurah(number: number): boolean {
  return number === 1 || number === 9
}

export const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'

/**
 * AlQuran.cloud prefixes the first ayah of most surahs with the Bismillah text.
 * Strip it so the standalone BismillahHeader isn't duplicated in the verse list.
 */
export function stripLeadingBismillah(text: string, surahNumber: number): string {
  if (isSpecialSurah(surahNumber)) return text
  // Match the Bismillah with or without diacritics at the very start.
  const re = /^بِسْمِ\s+[ٱا]للَّهِ\s+[ٱا]لرَّحْمَٰنِ\s+[ٱا]لرَّحِيمِ\s*/u
  return text.replace(re, '').trim()
}

/** Western-numeral mm:ss timestamp (player readability — never Arabic-Indic). */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
