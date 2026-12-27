import { create } from 'zustand'
import { persist, type PersistStorage } from 'zustand/middleware'
import { DEFAULT_NARRATION, type Lang } from '@/lib/reciters'
import { isRecord, saved, whole, within } from '@/lib/storage'

export type ThemeMode = 'system' | 'light' | 'dark'
export type TextView = 'both' | 'arabic' | 'translation'

export interface Place {
  /** Shown to the listener; null when the browser gave coordinates only. */
  label: string | null
  city?: string
  country?: string
  lat?: number
  lon?: number
}

interface Settings {
  /** Set only when the listener picks a language; otherwise the address decides. */
  language: Lang | null
  themeMode: ThemeMode
  /** null follows the language: translation on in English, off in Arabic. */
  textView: TextView | null
  arabicFontScale: number
  narrationId: number
  rate: number
  volume: number
  place: Place | null
  prayerNotifications: boolean
}

export const TEXT_SCALES = [0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75]

const defaults: Settings = {
  language: null,
  themeMode: 'system',
  textView: null,
  arabicFontScale: 1,
  narrationId: DEFAULT_NARRATION,
  rate: 1,
  volume: 1,
  place: null,
  prayerNotifications: false,
}

/** Settings saved by the earlier version of the site. */
interface LegacySettings {
  language?: Lang
  themeMode?: ThemeMode
  textView?: TextView
  arabicFontScale?: number
  defaultPlaybackRate?: number
  prayerCity?: string
  prayerCountry?: string
  prayerLat?: number | null
  prayerLon?: number | null
  prayerNotifications?: boolean
}

function fromLegacy(old: LegacySettings): Settings {
  const hasCoords = old.prayerLat != null && old.prayerLon != null
  // "Mecca" was the built-in default, so on its own it was never a choice.
  const chose = hasCoords || (old.prayerCity && old.prayerCity !== 'Mecca')
  return {
    ...defaults,
    // English was the default and always written; only Arabic was a clear choice.
    language: old.language === 'ar' ? 'ar' : null,
    themeMode: old.themeMode ?? 'system',
    textView: old.textView && old.textView !== 'both' ? old.textView : null,
    arabicFontScale: old.arabicFontScale ?? 1,
    rate: old.defaultPlaybackRate ?? 1,
    prayerNotifications: old.prayerNotifications ?? false,
    place: chose
      ? {
          label: old.prayerCity || null,
          city: old.prayerCity,
          country: old.prayerCountry,
          ...(hasCoords ? { lat: old.prayerLat!, lon: old.prayerLon! } : {}),
        }
      : null,
  }
}

/** Keeps every good value; a damaged one goes back to its default. */
function checked(read: unknown): Settings {
  if (!isRecord(read)) return defaults
  const one = <T,>(value: unknown, allowed: readonly T[], otherwise: T) => (allowed.includes(value as T) ? (value as T) : otherwise)
  const place = isRecord(read.place) ? (read.place as unknown as Place) : null
  const placed = place && ((within(place.lat, -90, 90) && within(place.lon, -180, 180)) || (typeof place.city === 'string' && place.city))
  return {
    language: one(read.language, ['en', 'ar', null] as const, null),
    themeMode: one(read.themeMode, ['system', 'light', 'dark'] as const, 'system'),
    textView: one(read.textView, ['both', 'arabic', 'translation', null] as const, null),
    arabicFontScale: within(read.arabicFontScale, 0.5, 3) ? read.arabicFontScale : defaults.arabicFontScale,
    narrationId: whole(read.narrationId, 1, 1e7) ? read.narrationId : defaults.narrationId,
    rate: within(read.rate, 0.5, 2) ? read.rate : defaults.rate,
    volume: within(read.volume, 0, 1) ? read.volume : defaults.volume,
    place: placed ? { ...place, label: typeof place.label === 'string' ? place.label : null } : null,
    prayerNotifications: read.prayerNotifications === true,
  }
}

export const useSettings = create<Settings>()(
  persist(() => defaults, {
    name: 'sama:settings',
    version: 1,
    storage: saved as PersistStorage<Settings>,
    merge: checked,
    migrate: (state, version) => (version === 0 ? fromLegacy((state ?? {}) as LegacySettings) : (state as Settings)),
  }),
)

export const setSettings = (patch: Partial<Settings>) => useSettings.setState(patch)
