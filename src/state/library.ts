import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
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
  completed: number[]
  khatamCount: number
}

export const useKhatam = create<Khatam>()(
  persist(() => ({ completed: [], khatamCount: 0 }) as Khatam, {
    name: 'sama:khatam',
    storage: saved as PersistStorage<Khatam>,
    merge: (state) => ({
      completed: numbers(isRecord(state) && state.completed, 1, 114),
      khatamCount: isRecord(state) && whole(state.khatamCount, 0, 1e6) ? state.khatamCount : 0,
    }),
  }),
)

/** Returns true when this surah completes a full khatam. */
export function markListened(surah: number): boolean {
  const { completed, khatamCount } = useKhatam.getState()
  if (completed.includes(surah)) return false
  const next = [...completed, surah]
  const finished = next.length === 114
  useKhatam.setState(finished ? { completed: [], khatamCount: khatamCount + 1 } : { completed: next })
  return finished
}

export const restartKhatam = () => useKhatam.setState({ completed: [] })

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
