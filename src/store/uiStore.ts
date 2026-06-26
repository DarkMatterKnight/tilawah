import { create } from 'zustand'

interface UIState {
  searchOpen: boolean
  settingsOpen: boolean
  openSearch: () => void
  closeSearch: () => void
  openSettings: () => void
  closeSettings: () => void
}

export const useUIStore = create<UIState>((set) => ({
  searchOpen: false,
  settingsOpen: false,
  openSearch: () => set({ searchOpen: true }),
  closeSearch: () => set({ searchOpen: false }),
  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
}))
