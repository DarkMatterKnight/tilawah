import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { getSurah } from '@/data/surahs'
import { addPages, checkRuns, countPages, isDay, pagesOfSurahs, portionFor, removePages, type KhatamPlan, type Portion, type Runs } from '@/lib/khatam'
import { pageOf, versesOn } from '@/lib/pages'
import { isRecord, numbers, read, saved, whole, within, write } from '@/lib/storage'
import { DEFAULT_NARRATION, findReciter } from '@/lib/reciters'

interface Favorites {
  reciterIds: number[]
  surahNumbers: number[]
}

/** The old site added its own Alafasy entry; he now has his real id. */
const LEGACY_ALAFASY = -1001
const ALAFASY = 123

export const useFavorites = create<Favorites>()(
  persist(() => ({ reciterIds: [], surahNumbers: [] }) as Favorites, {
    name: 'sama:favorites',
    version: 1,
    storage: saved as PersistStorage<Favorites>,
    migrate: (state) => {
      const ids = isRecord(state) && Array.isArray(state.reciterIds) ? state.reciterIds : []
      return {
        reciterIds: ids.map((id) => (id === LEGACY_ALAFASY ? ALAFASY : id)),
        surahNumbers: isRecord(state) ? (state.surahNumbers as number[]) : [],
      }
    },
    merge: (state) => ({
      reciterIds: numbers(isRecord(state) && state.reciterIds, 1, 1e7),
      surahNumbers: numbers(isRecord(state) && state.surahNumbers, 1, 114),
    }),
  }),
)

const toggle = (list: number[], id: number) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
export const toggleReciter = (id: number) => useFavorites.setState((s) => ({ reciterIds: toggle(s.reciterIds, id) }))
export const toggleSurah = (n: number) => useFavorites.setState((s) => ({ surahNumbers: toggle(s.surahNumbers, n) }))

interface Khatam {
  /** Surahs heard to the end in this khatam. */
  completed: number[]
  khatamCount: number
  /** Pages read or heard, whichever way they were finished. */
  pages: Runs
  plan: KhatamPlan | null
  /** Fixed for the day, so finishing it is finishing it. */
  today: Portion | null
}

const fresh: Khatam = { completed: [], khatamCount: 0, pages: [], plan: null, today: null }

function checkedPlan(v: unknown): KhatamPlan | null {
  return isRecord(v) && isDay(v.start) && whole(v.days, 3, 365) ? { start: v.start, days: v.days } : null
}
function checkedPortion(v: unknown): Portion | null {
  return isRecord(v) && isDay(v.day) && whole(v.from, 1, 604) && whole(v.to, v.from, 604) ? { day: v.day, from: v.from, to: v.to } : null
}

export const useKhatam = create<Khatam>()(
  persist(() => fresh, {
    name: 'sama:khatam',
    version: 1,
    storage: saved as PersistStorage<Khatam>,
    // Until now only whole surahs were counted; their pages carry over.
    migrate: (state) => ({ ...(isRecord(state) ? state : {}), pages: pagesOfSurahs(numbers(isRecord(state) && state.completed, 1, 114)) }) as Khatam,
    merge: (state) => {
      if (!isRecord(state)) return fresh
      const plan = checkedPlan(state.plan)
      return {
        completed: numbers(state.completed, 1, 114),
        khatamCount: whole(state.khatamCount, 0, 1e6) ? state.khatamCount : 0,
        pages: checkRuns(state.pages),
        plan,
        today: plan && checkedPortion(state.today),
      }
    },
  }),
)

/** Marks pages as read. Returns true when they complete the whole Quran. */
export function markPages(from: number, to = from): boolean {
  const { pages, khatamCount } = useKhatam.getState()
  const next = addPages(pages, from, to)
  if (countPages(next) < 604) {
    useKhatam.setState({ pages: next })
    return false
  }
  useKhatam.setState({ ...fresh, khatamCount: khatamCount + 1 })
  return true
}

export const unmarkPages = (from: number, to: number) => useKhatam.setState((s) => ({ pages: removePages(s.pages, from, to) }))

/** A surah was heard to its end. Returns true when that completes the Quran. */
export function markListened(surah: number): boolean {
  const { completed } = useKhatam.getState()
  const next = completed.includes(surah) ? completed : [...completed, surah]
  useKhatam.setState({ completed: next })
  // Short surahs share a page; it counts once every surah on it was heard.
  const heard = new Set(next)
  for (let p = pageOf(surah, 1); p <= pageOf(surah, getSurah(surah)!.ayahCount); p++) {
    if (versesOn(p).every(([s]) => heard.has(s)) && markPages(p)) return true
  }
  return false
}

export const startKhatam = (plan: KhatamPlan) => useKhatam.setState({ plan, today: null })
export const stopKhatam = () => useKhatam.setState({ plan: null, today: null })
export const restartKhatam = () => useKhatam.setState({ completed: [], pages: [], today: null })

/** Today's portion, made once a day and then kept. */
export function portionToday(day: string): Portion | null {
  const { plan, pages, today } = useKhatam.getState()
  if (!plan) return null
  if (today?.day === day) return today
  const portion = portionFor(plan, pages, day)
  useKhatam.setState({ today: portion })
  return portion
}

export interface HistoryEntry {
  surahNumber: number
  reciterId: number
  moshafId: number
  position: number
  ayah?: number
  ts: number
}

const RECENT_MAX = 16

/** Entries point at a recording; older ones may name one that no longer exists. */
function repair(e: HistoryEntry): HistoryEntry | null {
  if (!isRecord(e) || !whole(e.surahNumber, 1, 114) || !within(e.position, 0, 1e6)) return null
  if (e.reciterId === LEGACY_ALAFASY) return { ...e, reciterId: ALAFASY, moshafId: DEFAULT_NARRATION }
  if (e.reciterId < 0) return null
  if (e.moshafId) return e
  const narration = findReciter(e.reciterId)?.narrations[0]
  return narration ? { ...e, moshafId: narration.id } : null
}

export const getContinue = (): HistoryEntry | null => {
  const entry = read<HistoryEntry>('continue-listening')
  return entry ? repair(entry) : null
}

export const saveContinue = (entry: HistoryEntry) => write('continue-listening', entry)

export const getRecent = (): HistoryEntry[] => {
  const list = read<HistoryEntry[]>('recently-played')
  return Array.isArray(list) ? list.map(repair).filter((e): e is HistoryEntry => e !== null) : []
}

export function addRecent(entry: HistoryEntry): void {
  const rest = getRecent().filter((e) => e.surahNumber !== entry.surahNumber || e.reciterId !== entry.reciterId)
  write('recently-played', [entry, ...rest].slice(0, RECENT_MAX))
}
