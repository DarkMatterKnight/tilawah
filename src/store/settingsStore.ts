import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UILanguage, PlaybackRate } from '@/types'

export type TextView = 'arabic' | 'both' | 'translation'

interface SettingsState {
  language: UILanguage
  textView: TextView
  arabicFontScale: number // 1 = base; affects ayah Arabic size
  tajweed: boolean
  defaultPlaybackRate: PlaybackRate
  defaultVolume: number
  prayerCity: string
  prayerCountry: string
  setLanguage: (l: UILanguage) => void
  setTextView: (v: TextView) => void
  setArabicFontScale: (n: number) => void
  setTajweed: (b: boolean) => void
  setDefaultPlaybackRate: (r: PlaybackRate) => void
  setDefaultVolume: (v: number) => void
  setPrayerLocation: (city: string, country: string) => void
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'en',
      textView: 'both',
      arabicFontScale: 1,
      tajweed: false,
      defaultPlaybackRate: 1,
      defaultVolume: 0.9,
      prayerCity: 'Mecca',
      prayerCountry: 'Saudi Arabia',
      setLanguage: (language) => set({ language }),
      setTextView: (textView) => set({ textView }),
      setArabicFontScale: (arabicFontScale) =>
        set({ arabicFontScale: Math.min(1.8, Math.max(0.8, arabicFontScale)) }),
      setTajweed: (tajweed) => set({ tajweed }),
      setDefaultPlaybackRate: (defaultPlaybackRate) => set({ defaultPlaybackRate }),
      setDefaultVolume: (defaultVolume) => set({ defaultVolume }),
      setPrayerLocation: (prayerCity, prayerCountry) => set({ prayerCity, prayerCountry }),
    }),
    { name: 'sama:settings' },
  ),
)
