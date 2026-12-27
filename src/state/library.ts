import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { read, write } from '@/lib/storage'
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
    migrate: (state) => {
      const old = state as Favorites
      return {
        reciterIds: [...new Set(old.reciterIds.map((id) => (id === LEGACY_ALAFASY ? ALAFASY : id)))],
        surahNumbers: old.surahNumbers,
      }
    },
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
  persist(() => ({ completed: [], khatamCount: 0 }) as Khatam, { name: 'sama:khatam' }),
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
  if (e.reciterId === LEGACY_ALAFASY) return { ...e, reciterId: ALAFASY, moshafId: DEFAULT_NARRATION }
  if (e.reciterId < 0) return null
  if (e.moshafId) return e
  const narration = findReciter(e.reciterId)?.narrations[0]
  return narration ? { ...e, moshafId: narration.id } : null
}

export const getContinue = (): HistoryEntry | null => {
  const entry = read<HistoryEntry>('continue-listening')
  return entry && repair(entry)
}

export const saveContinue = (entry: HistoryEntry) => write('continue-listening', entry)

export const getRecent = (): HistoryEntry[] =>
  (read<HistoryEntry[]>('recently-played') ?? []).map(repair).filter((e): e is HistoryEntry => e !== null)

export function addRecent(entry: HistoryEntry): void {
  const rest = getRecent().filter((e) => e.surahNumber !== entry.surahNumber || e.reciterId !== entry.reciterId)
  write('recently-played', [entry, ...rest].slice(0, RECENT_MAX))
}
