import type { Ayah, SurahText } from '@/types'
import { cacheGet, cacheSet } from '../cache'
import { isSpecialSurah, stripLeadingBismillah } from '../arabic'
import { getSurah } from '@/data/surahs'

const ALQURAN_BASE = 'https://api.alquran.cloud/v1'
const JSDELIVR_BASE = 'https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1'

interface AqAyah {
  number: number
  text: string
  numberInSurah: number
  juz: number
}
interface AqEdition {
  identifier: string
  ayahs: AqAyah[]
}
interface AqResponse {
  code: number
  status: string
  data: AqEdition[]
}

interface FawazAyah {
  chapter: number
  verse: number
  text: string
}
interface FawazEdition {
  quran: FawazAyah[]
}

function cacheKey(n: number): string {
  return `surah-text:${n}`
}

/** Primary path: AlQuran.cloud returns Arabic + English in one call. */
async function fetchFromAlQuran(n: number): Promise<SurahText> {
  const res = await fetch(`${ALQURAN_BASE}/surah/${n}/editions/quran-uthmani,en.sahih`)
  if (!res.ok) throw new Error(`alquran ${res.status}`)
  const json = (await res.json()) as AqResponse
  const arabic = json.data?.[0]
  const english = json.data?.[1]
  if (!arabic?.ayahs?.length) throw new Error('alquran: missing arabic')

  const ayahs: Ayah[] = arabic.ayahs.map((a, i) => ({
    number: a.number,
    numberInSurah: a.numberInSurah,
    text: i === 0 ? stripLeadingBismillah(a.text, n) : a.text,
    translation: english?.ayahs?.[i]?.text,
    juz: a.juz,
  }))

  return { number: n, ayahs, hasBismillah: !isSpecialSurah(n) }
}

/** Fallback path: fawazahmed0 static JSON on jsDelivr (two fetches). */
async function fetchFromJsDelivr(n: number): Promise<SurahText> {
  const [arRes, enRes] = await Promise.all([
    fetch(`${JSDELIVR_BASE}/editions/ara-quranuthmani.json`),
    fetch(`${JSDELIVR_BASE}/editions/eng-sahihintl.json`),
  ])
  if (!arRes.ok) throw new Error(`jsdelivr ar ${arRes.status}`)
  const ar = (await arRes.json()) as FawazEdition
  const en = enRes.ok ? ((await enRes.json()) as FawazEdition) : null

  const meta = getSurah(n)
  const arVerses = ar.quran.filter((v) => v.chapter === n)
  if (arVerses.length === 0) throw new Error('jsdelivr: missing surah')
  const enVerses = en?.quran.filter((v) => v.chapter === n) ?? []

  const ayahs: Ayah[] = arVerses.map((v, i) => ({
    number: v.verse,
    numberInSurah: v.verse,
    text: i === 0 ? stripLeadingBismillah(v.text, n) : v.text,
    translation: enVerses[i]?.text,
    juz: meta?.juzStart ?? 1,
  }))

  return { number: n, ayahs, hasBismillah: !isSpecialSurah(n) }
}

/**
 * Get Arabic + translation for a surah. Text is immutable, so it's cached
 * indefinitely. Falls back to jsDelivr if AlQuran.cloud fails.
 */
export async function getSurahText(n: number): Promise<SurahText> {
  const cached = cacheGet<SurahText>(cacheKey(n))
  if (cached) return cached

  let text: SurahText
  try {
    text = await fetchFromAlQuran(n)
  } catch {
    text = await fetchFromJsDelivr(n)
  }
  cacheSet(cacheKey(n), text) // no TTL — immutable
  return text
}
