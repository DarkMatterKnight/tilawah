import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface FavoritesState {
  reciterIds: number[]
  surahNumbers: number[]
  toggleReciter: (id: number) => void
  toggleSurah: (n: number) => void
  isReciterFavorite: (id: number) => boolean
  isSurahFavorite: (n: number) => boolean
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      reciterIds: [],
      surahNumbers: [],
      toggleReciter: (id) =>
        set((s) => ({
          reciterIds: s.reciterIds.includes(id)
            ? s.reciterIds.filter((x) => x !== id)
            : [...s.reciterIds, id],
        })),
      toggleSurah: (n) =>
        set((s) => ({
          surahNumbers: s.surahNumbers.includes(n)
            ? s.surahNumbers.filter((x) => x !== n)
            : [...s.surahNumbers, n],
        })),
      isReciterFavorite: (id) => get().reciterIds.includes(id),
      isSurahFavorite: (n) => get().surahNumbers.includes(n),
    }),
    { name: 'sama:favorites' },
  ),
)
