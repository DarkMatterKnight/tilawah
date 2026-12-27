import { SURAHS, type Surah } from '@/data/surahs'
import { WELL_KNOWN, type Reciter } from './reciters'

/** Makes "الإخلاص", "الاخلاص" and "اخلاص" (or "Al-Kahf" and "kahf") match. */
export function simplify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/عبد (?=ال)/g, 'عبد')
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’‘`-]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

const surahIndex = SURAHS.map((s) => ({
  surah: s,
  text: simplify(`${s.nameTransliteration} ${s.nameEnglish} ${s.nameArabic} ${s.nameTransliteration.replace(/^.+?-/, '')}`),
}))

export function findSurahs(query: string): Surah[] {
  const q = simplify(query).replace(/^(surah|surat|سوره) /, '')
  if (!q) return SURAHS
  if (/^\d+$/.test(q)) return SURAHS.filter((s) => String(s.number).startsWith(q))
  return surahIndex.filter((e) => e.text.includes(q)).map((e) => e.surah)
}

export function findReciters(list: Reciter[], query: string): Reciter[] {
  const words = simplify(query).split(' ')
  return list.filter((r) => {
    const text = simplify(`${r.name.en} ${r.name.ar}`)
    return words.every((w) => text.includes(w))
  })
}

/** Reads "2:255" or "2 255" as a verse. */
export function findVerse(query: string): { surah: Surah; ayah: number } | null {
  const m = /^(\d{1,3})\s*[:\s]\s*(\d{1,3})$/.exec(simplify(query))
  const surah = m && SURAHS[Number(m[1]) - 1]
  const ayah = m ? Number(m[2]) : 0
  return surah && ayah >= 1 && ayah <= surah.ayahCount ? { surah, ayah } : null
}

export function orderReciters(list: Reciter[], lang: 'en' | 'ar'): { wellKnown: Reciter[]; others: Reciter[] } {
  const known = new Set(WELL_KNOWN)
  const byId = new Map(list.map((r) => [r.id, r]))
  return {
    wellKnown: WELL_KNOWN.flatMap((id) => byId.get(id) ?? []),
    others: list.filter((r) => !known.has(r.id)).sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang)),
  }
}
