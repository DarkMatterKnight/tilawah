import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const TOTAL_SURAHS = 114

interface KhatamState {
  /** Surah numbers listened to completion in the current cycle. */
  completed: number[]
  /** Lifetime count of full Qurans completed. */
  khatamCount: number
  /** Transient: true right after the 114th surah completes, until dismissed. */
  justCompleted: boolean
  markListened: (surahNumber: number) => void
  reset: () => void
  dismissCelebration: () => void
}

export const useKhatamStore = create<KhatamState>()(
  persist(
    (set, get) => ({
      completed: [],
      khatamCount: 0,
      justCompleted: false,
      markListened: (surahNumber) => {
        if (get().completed.includes(surahNumber)) return
        const completed = [...get().completed, surahNumber]
        if (completed.length >= TOTAL_SURAHS) {
          set({ completed: [], khatamCount: get().khatamCount + 1, justCompleted: true })
        } else {
          set({ completed })
        }
      },
      reset: () => set({ completed: [] }),
      dismissCelebration: () => set({ justCompleted: false }),
    }),
    { name: 'sama:khatam' },
  ),
)

export { TOTAL_SURAHS }
