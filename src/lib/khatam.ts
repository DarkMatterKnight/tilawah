import { SURAHS } from '@/data/surahs'
import { PAGE_COUNT, versesOn } from './pages'

/** Pages read, as runs in order: [[1, 21], [40, 41]]. */
export type Runs = [from: number, to: number][]

export const hasPage = (runs: Runs, page: number) => runs.some(([a, b]) => a <= page && page <= b)
export const countPages = (runs: Runs) => runs.reduce((n, [a, b]) => n + b - a + 1, 0)

export function addPages(runs: Runs, from: number, to: number): Runs {
  const out: Runs = []
  let [a, b] = [from, to]
  for (const [x, y] of runs) {
    if (y < a - 1 || x > b + 1) out.push([x, y])
    else [a, b] = [Math.min(a, x), Math.max(b, y)]
  }
  return [...out, [a, b] as [number, number]].sort((p, q) => p[0] - q[0])
}

export const removePages = (runs: Runs, from: number, to: number): Runs =>
  runs.flatMap(([x, y]): Runs => {
    if (y < from || x > to) return [[x, y]]
    const left: Runs = x < from ? [[x, from - 1]] : []
    return y > to ? [...left, [to + 1, y]] : left
  })

/** Only well-formed runs inside the Mushaf survive. */
export const checkRuns = (v: unknown): Runs =>
  (Array.isArray(v) ? v : []).reduce<Runs>((runs, r) => {
    const ok = Array.isArray(r) && Number.isInteger(r[0]) && Number.isInteger(r[1]) && 1 <= r[0] && r[0] <= r[1] && r[1] <= PAGE_COUNT
    return ok ? addPages(runs, r[0], r[1]) : runs
  }, [])

export function firstUnread(runs: Runs): number {
  return runs[0]?.[0] === 1 ? runs[0][1] + 1 : 1
}

/** Pages on which every surah has been heard to its end. */
export function pagesOfSurahs(surahs: Iterable<number>): Runs {
  const heard = new Set(surahs)
  let runs: Runs = []
  for (let p = 1; p <= PAGE_COUNT; p++) if (versesOn(p).every(([s]) => heard.has(s))) runs = addPages(runs, p, p)
  return runs
}

// ── days ───────────────────────────────────────────────────────────────────

/** The listener's own calendar day, as 2027-02-08. */
export const dayOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))
/** Whole days from one to another; counted at noon UTC so clock changes don't matter. */
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00Z`) - Date.parse(`${from}T12:00Z`)) / 86_400_000)
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

export const unread = (runs: Runs, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((p) => !hasPage(runs, p))

export interface KhatamPlan {
  start: string
  days: number
}

export interface Portion {
  day: string
  from: number
  to: number
}

/**
 * Today's part: what is left, shared equally over the days that are left. A
 * missed day is spread over the rest instead of piling up. Once the time is
 * over, the usual daily amount carries on until the end.
 */
export function portionFor(plan: KhatamPlan, runs: Runs, day: string): Portion | null {
  const passed = daysBetween(plan.start, day)
  const from = firstUnread(runs)
  if (passed < 0 || from > PAGE_COUNT) return null
  const left = PAGE_COUNT - countPages(runs)
  const remaining = plan.days - passed
  const pages = Math.max(1, Math.ceil(remaining > 0 ? left / remaining : PAGE_COUNT / plan.days))
  // Pages already read further on are stepped over, not counted twice.
  let to = from
  for (let n = 1; n < pages && to < PAGE_COUNT; ) if (!hasPage(runs, ++to)) n++
  while (to > from && hasPage(runs, to)) to--
  return { day, from, to }
}

// ── Ramadan ────────────────────────────────────────────────────────────────

const hijri = (() => {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { month: 'numeric', day: 'numeric', timeZone: 'UTC' })
  } catch {
    return null
  }
})()
const hijriMonth = (day: string) => Number(hijri?.formatToParts(new Date(`${day}T12:00Z`)).find((p) => p.type === 'month')?.value)

/**
 * This or the coming Ramadan by the Umm al-Qura calendar. Where the moon is
 * sighted it can begin a day later. Null when the device has no such calendar.
 */
export function ramadan(today: string): KhatamPlan | null {
  if (!hijri || !(hijriMonth(today) >= 1)) return null
  let start = today
  if (hijriMonth(today) === 9) while (hijriMonth(addDays(start, -1)) === 9) start = addDays(start, -1)
  else for (let i = 0; hijriMonth(start) !== 9; i++, start = addDays(start, 1)) if (i > 360) return null
  let days = 29
  if (hijriMonth(addDays(start, 29)) === 9) days = 30
  return { start, days }
}

/** Minutes to listen to one page: quick and slow reciters, measured over whole recordings. */
export const MINUTES_A_PAGE = [2.1, 4.3] as const
export const surahsIn = (from: number, to: number) => [...new Set([...versesOn(from), ...versesOn(to)].map(([s]) => s))].map((n) => SURAHS[n - 1])
