import { SURAH_ALIASES } from '@/data/aliases'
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

const joined = (text: string) => simplify(text).replace(/ /g, '')
/** "al kahf", "al-kahf" and "kahf" are the same name. */
const bare = (text: string) => simplify(text.replace(/-/g, ' ')).replace(/^(al|ar|as|ash|ad|adh|an|at|az|aal) (e )?(?=\S{2})/, '').replace(/ /g, '')

const surahIndex = SURAHS.map((s) => ({
  surah: s,
  names: [s.nameTransliteration, s.nameEnglish, s.nameArabic, ...(SURAH_ALIASES[s.number] ?? [])].flatMap((n) => [joined(n), bare(n)]),
}))

/** Exact names first, then names that begin with the search, then the rest. */
export function findSurahs(query: string): Surah[] {
  const q = query.trim().replace(/^(surah|surat|sura|سورة|سوره)\s+/i, '')
  if (!simplify(q)) return SURAHS
  if (/^\d+$/.test(simplify(q))) return SURAHS.filter((s) => String(s.number).startsWith(simplify(q)))
  const wanted = [joined(q), bare(q)]
  return surahIndex
    .map(({ surah, names }) => ({
      surah,
      rank: names.some((n) => wanted.includes(n)) ? 0 : names.some((n) => wanted.some((w) => n.startsWith(w))) ? 1 : names.some((n) => n.includes(wanted[0])) ? 2 : 3,
    }))
    .filter((r) => r.rank < 3)
    .sort((x, y) => x.rank - y.rank)
    .map((r) => r.surah)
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
