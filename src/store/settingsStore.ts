import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { UILanguage, PlaybackRate } from '@/types'

export type TextView = 'arabic' | 'both' | 'translation'
export type ThemeMode = 'system' | 'light' | 'dark'
export type DarkTheme = 'midnight' | 'charcoal' | 'warm'
export type Accent = 'emerald' | 'gold' | 'blue'
/** The app's visual identity — a full palette + motif shift, not just a color swap. */
export type Identity = 'auto' | 'manuscript' | 'muqarnas' | 'nightVigil'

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
  /** Set when the user grants geolocation — takes priority over city/country for lookups. */
  prayerLat: number | null
  prayerLon: number | null
  /** Foreground notification when a prayer time arrives (requires browser permission). */
  prayerNotifications: boolean
  /** 'auto' picks by time of day; overrides Theme/Accent below while active. */
  identity: Identity
  setLanguage: (l: UILanguage) => void
  setThemeMode: (m: ThemeMode) => void
  setDarkTheme: (t: DarkTheme) => void
  setAccent: (a: Accent) => void
  setTextView: (v: TextView) => void
  setArabicFontScale: (n: number) => void
  setTajweed: (b: boolean) => void
  setDefaultPlaybackRate: (r: PlaybackRate) => void
  setDefaultVolume: (v: number) => void
  /** Manual city/country entry — clears any geolocation coordinates. */
  setPrayerLocation: (city: string, country: string) => void
  /** From geolocation; cityLabel/countryLabel come from best-effort reverse geocoding. */
  setPrayerCoords: (lat: number, lon: number, cityLabel?: string, countryLabel?: string) => void
  setPrayerNotifications: (b: boolean) => void
  setIdentity: (i: Identity) => void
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
      prayerLat: null,
      prayerLon: null,
      prayerNotifications: false,
      identity: 'auto',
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
      setPrayerLocation: (prayerCity, prayerCountry) => set({ prayerCity, prayerCountry, prayerLat: null, prayerLon: null }),
      setPrayerCoords: (prayerLat, prayerLon, cityLabel, countryLabel) =>
        set((s) => ({
          prayerLat,
          prayerLon,
          prayerCity: cityLabel ?? s.prayerCity,
          prayerCountry: countryLabel ?? s.prayerCountry,
        })),
      setPrayerNotifications: (prayerNotifications) => set({ prayerNotifications }),
      setIdentity: (identity) => set({ identity }),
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

/** Theme-color per resolved identity — takes precedence over THEME_COLOR while an identity is active. */
export const IDENTITY_THEME_COLOR: Record<Exclude<Identity, 'auto'>, string> = {
  manuscript: '#f3ecdd',
  muqarnas: '#123a3e',
  nightVigil: '#0a0d14',
}
