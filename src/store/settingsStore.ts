import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UILanguage, PlaybackRate } from '@/types'

export type TextView = 'arabic' | 'both' | 'translation'
export type ThemeMode = 'system' | 'light' | 'dark'
export type DarkTheme = 'midnight' | 'charcoal' | 'warm'
export type Accent = 'emerald' | 'gold' | 'blue'

interface SettingsState {
  language: UILanguage
  themeMode: ThemeMode
  darkTheme: DarkTheme // which dark preset to use when dark is active
  accent: Accent
  textView: TextView
  arabicFontScale: number // 1 = base; affects ayah Arabic size
  tajweed: boolean
  defaultPlaybackRate: PlaybackRate
  defaultVolume: number
  prayerCity: string
  prayerCountry: string
  setLanguage: (l: UILanguage) => void
  setThemeMode: (m: ThemeMode) => void
  setDarkTheme: (t: DarkTheme) => void
  setAccent: (a: Accent) => void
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
      themeMode: 'system',
      darkTheme: 'midnight',
      accent: 'emerald',
      textView: 'both',
      arabicFontScale: 1,
      tajweed: false,
      defaultPlaybackRate: 1,
      defaultVolume: 0.9,
      prayerCity: 'Mecca',
      prayerCountry: 'Saudi Arabia',
      setLanguage: (language) => set({ language }),
      setThemeMode: (themeMode) => set({ themeMode }),
      setDarkTheme: (darkTheme) => set({ darkTheme }),
      setAccent: (accent) => set({ accent }),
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

/** Theme-color meta values per theme (for the browser chrome / status bar). */
export const THEME_COLOR: Record<string, string> = {
  midnight: '#121317',
  charcoal: '#15161a',
  warm: '#16130f',
  light: '#f7f5f1',
}
