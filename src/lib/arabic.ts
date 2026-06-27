// Arabic text + numeral helpers.

const ARABIC_INDIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

/** Convert digits in a number/string to Arabic-Indic numerals (decorative). */
export function toArabicIndic(n: number | string): string {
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

// Combining marks / quranic annotation signs to ignore when comparing letters.
const ARABIC_DIACRITIC = /[ؐ-ًؚ-ٰٟۖ-ۭ]/

/** Reduce a single Arabic char to its bare-letter form ('' if it's a mark). */
function bareLetter(ch: string): string {
  if (ARABIC_DIACRITIC.test(ch)) return ''
  if (ch === 'ـ' || /\s/.test(ch)) return '' // tatweel / whitespace
  if ('ٱآإأٲٳ'.includes(ch)) return 'ا' // alef variants
  if ('يىئیۍېﻱﻲ'.includes(ch)) return 'ي' // yeh / alef-maqsura variants (Uthmani uses ـیـ)
  if ('ةۃ'.includes(ch)) return 'ه' // taa marbuta
  if ('ؤ'.includes(ch)) return 'و'
  return ch
}

function bareWord(s: string): string {
  let out = ''
  for (const ch of s) out += bareLetter(ch)
  return out
}

const BISMILLAH_BARE = bareWord(BISMILLAH) // بسماللهالرحمنالرحيم

/**
 * The Bismillah is prefixed to the first ayah by several editions, in glyph
 * forms that vary (plain vs Uthmani superscripts). Strip it robustly by
 * comparing diacritic-stripped letters so the standalone BismillahHeader isn't
 * duplicated. Returns the remaining ayah text (e.g. "الٓمٓ" for Al-Baqarah).
 */
export function stripLeadingBismillah(text: string, surahNumber: number): string {
  if (isSpecialSurah(surahNumber)) return text
  let bare = ''
  for (let i = 0; i < text.length; i++) {
    bare += bareLetter(text[i])
    if (bare === BISMILLAH_BARE) {
      // Also consume the final letter's trailing marks/space so no stray
      // diacritic (e.g. the kasra under the last mīm) leaks into the ayah.
      let j = i + 1
      while (j < text.length && (ARABIC_DIACRITIC.test(text[j]) || /\s/.test(text[j]) || text[j] === 'ـ')) j++
      return text.slice(j).trim()
    }
    if (!BISMILLAH_BARE.startsWith(bare)) break // diverged — no leading bismillah
  }
  return text
}

/** Western-numeral mm:ss timestamp (player readability — never Arabic-Indic). */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}
