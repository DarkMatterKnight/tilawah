import { PASSAGES, SURAH_ALIASES } from '@/data/aliases'
import { SURAHS, type Surah } from '@/data/surahs'
import { juzLabel } from './i18n'
import { juzName, juzParts } from './pages'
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

/** Words people add that say nothing about which surah: "سورة يس مكتوبة كاملة mp3". */
const NOISE =
  /(^|\s)(كم عدد (ايات|آيات)|كم صفح[ةه]|في اي جزء|في أي جزء|مكتوب[ةه]?|كامل[ةه]?|كاملا|كاملاً|بالتشكيل|بخط كبير|من المصحف|تحميل|استماع|قراء[ةه]|تلاو[ةه]|مكرر[ةه]?|للاطفال|للأطفال|للحفظ|mp3|pdf|full|download|audio|recitation|listen( to)?)(?=\s|$)/gi
export const withoutNoise = (query: string) => query.replace(NOISE, ' ').replace(NOISE, ' ').replace(/\s+/g, ' ').trim() || query.trim()

/** "سورة الكهف بصوت المعيقلي", "kahf by sudais" or just "الكهف المعيقلي". */
export function findRecorded(list: Reciter[], query: string): { surah: Surah; reciter: Reciter; narrationId: number }[] {
  const q = withoutNoise(query)
  const pairs: [string, string][] = []
  const said = /^(.+?)\s+(?:بصوت|by|للشيخ|للقارئ|القارئ|الشيخ)\s+(.+)$/i.exec(q)
  if (said) pairs.push([said[1], said[2]])
  else {
    const words = q.split(' ')
    for (let i = 1; i < words.length; i++) pairs.push([words.slice(0, i).join(' '), words.slice(i).join(' ')], [words.slice(i).join(' '), words.slice(0, i).join(' ')])
  }
  for (const [left, right] of pairs) {
    if (simplify(right).length < 3) continue
    const [surah] = exactSurahs(left)
    if (!surah) continue
    const known = new Map(WELL_KNOWN.map((id, i) => [id, i]))
    const found = findReciters(list, right.replace(/^(الشيخ|القارئ|sheikh|shaikh)\s+/i, ''))
      .flatMap((reciter) => {
        const narration = reciter.narrations.find((n) => n.surahs.includes(surah.number))
        return narration ? [{ surah, reciter, narrationId: narration.id }] : []
      })
      .sort((a, b) => (known.get(a.reciter.id) ?? 99) - (known.get(b.reciter.id) ?? 99))
    if (found.length) return found.slice(0, 4)
  }
  return []
}

const exactSurahs = (name: string): Surah[] => {
  const q = name.trim().replace(/^(surah|surat|sura|سورة|سوره)\s+/i, '')
  const wanted = [joined(q), bare(q)].filter((w) => w.length > 1)
  return surahIndex.filter((s) => s.names.some((n) => wanted.includes(n))).map((s) => s.surah)
}

/** Exact names first, then names that begin with the search, then the rest. */
export function findSurahs(query: string): Surah[] {
  const q = withoutNoise(query).replace(/^(surah|surat|sura|سورة|سوره)\s+/i, '')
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

/** Passages and juz known by a name, or "juz 30". */
export function findNamed(query: string): { to: string; name: Record<'en' | 'ar', string>; surah: number }[] {
  const q = joined(withoutNoise(query))
  if (q.length < 3) return []
  // "Al-Kahf" means the surah, not a few of its verses.
  const isSurah = surahIndex.some((s) => s.names.includes(q) || s.names.includes(bare(withoutNoise(query))))
  const passages = (isSurah ? [] : PASSAGES).filter((p) => [p.name.en, p.name.ar, ...p.aliases].some((n) => joined(n).includes(q))).map((p) => ({
    to: `/${p.slug}`,
    name: p.name,
    surah: p.parts[0].surah,
  }))
  const juz = Array.from({ length: 30 }, (_, i) => i + 1)
    .filter((n) => {
      const names = [juzName(n, 'en'), juzName(n, 'ar')].filter(Boolean).map(joined)
      return [`juz${n}`, `para${n}`, `sipara${n}`, `الجزء${n}`, `جزء${n}`, joined(juzLabel(n, 'ar')), joined(juzLabel(n, 'ar')).replace(/^ال/, '')].includes(q) || names.includes(q)
    })
    .map((n) => ({
      to: `/juz/${n}`,
      name: {
        en: [`Juz ${n}`, juzName(n, 'en')].filter(Boolean).join(', '),
        ar: [juzLabel(n, 'ar'), juzName(n, 'ar')].filter(Boolean).join('، '),
      },
      surah: juzParts(n)[0].surah,
    }))
  return [...passages, ...juz]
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
