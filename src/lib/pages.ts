import starts from '@/data/pages.json'
import { SURAHS } from '@/data/surahs'

export const PAGE_COUNT = 604
const STARTS = starts as [surah: number, ayah: number][]

/** Part of a verse on one line; the last part also has the verse number. */
export type Segment = [surah: number, ayah: number, words: string, end?: string]
/** A surah's name, 0 for the basmala, or a line of text. */
export type Row = number | Segment[]

/** The page of the Madinah Mushaf that a verse is on. No verse crosses pages. */
export function pageOf(surah: number, ayah: number): number {
  let lo = 0
  let hi = PAGE_COUNT
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    const [s, a] = STARTS[mid]
    if (s < surah || (s === surah && a <= Math.max(1, ayah))) lo = mid + 1
    else hi = mid
  }
  return lo
}

export const firstOn = (page: number) => STARTS[page - 1]

/** Every verse on a page, in order. */
export function versesOn(page: number): [surah: number, ayah: number][] {
  const out: [number, number][] = []
  let [s, a] = STARTS[page - 1]
  const [endS, endA] = STARTS[page] ?? [115, 1]
  while (s < endS || (s === endS && a < endA)) {
    out.push([s, a])
    if (a < SURAHS[s - 1].ayahCount) a++
    else {
      s++
      a = 1
    }
  }
  return out
}

const rows = new Map<number, Row[]>()
export const getRows = (page: number) => rows.get(page)
export async function loadRows(page: number): Promise<Row[]> {
  const ready = rows.get(page)
  if (ready) return ready
  const res = await fetch(`/data/page/${page}.json`)
  if (!res.ok) throw new Error(`Page ${page}: ${res.status}`)
  const data = (await res.json()) as Row[]
  rows.set(page, data)
  return data
}

/** Each page has its own font, made by the King Fahd Complex. */
export const fontUrl = (page: number) => `https://verses.quran.foundation/fonts/quran/hafs/v2/woff2/p${page}.woff2`
const ready = new Set<number>()
const fonts = new Map<number, Promise<void>>()
export const hasFont = (page: number) => ready.has(page)
export function loadFont(page: number): Promise<void> {
  let pending = fonts.get(page)
  if (!pending) {
    const face = new FontFace(`mushaf-${page}`, `url(${fontUrl(page)})`)
    pending = face.load().then(
      () => {
        document.fonts.add(face)
        ready.add(page)
      },
      (error) => {
        fonts.delete(page) // it may load next time
        throw error
      },
    )
    fonts.set(page, pending)
  }
  return pending
}

export const loadPage = (page: number) => Promise.all([loadRows(page), loadFont(page)])
