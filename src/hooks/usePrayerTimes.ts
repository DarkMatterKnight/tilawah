import { useEffect, useState } from 'react'
import { useSettingsStore } from '@/store/settingsStore'
import { cacheGet, cacheSet, TTL } from '@/lib/cache'
import { getTimingsByCity, getTimingsByCoords } from '@/lib/api/prayer'

export const PRAYER_ORDER = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const

export interface NextPrayer {
  name: string
  time: string // HH:MM
  countdown: string // H:MM:SS until it begins
}

function parseToday(time: string): Date {
  const [h, m] = time.split(':').map((n) => parseInt(n, 10))
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d
}

function computeNext(timings: Record<string, string>): NextPrayer | null {
  const now = new Date()
  for (const name of PRAYER_ORDER) {
    const raw = timings[name]
    if (!raw) continue
    const t = parseToday(raw.slice(0, 5))
    if (t > now) {
      const diff = t.getTime() - now.getTime()
      return { name, time: raw.slice(0, 5), countdown: formatCountdown(diff) }
    }
  }
  // After Isha → next is tomorrow's Fajr.
  const fajr = timings['Fajr']
  if (fajr) {
    const t = parseToday(fajr.slice(0, 5))
    t.setDate(t.getDate() + 1)
    return { name: 'Fajr', time: fajr.slice(0, 5), countdown: formatCountdown(t.getTime() - now.getTime()) }
  }
  return null
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export interface PrayerSchedule {
  /** Raw HH:MM:SS map (Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha, ...) — null until loaded. */
  timings: Record<string, string> | null
  next: NextPrayer | null
}

/**
 * Daily prayer timings — from GPS coordinates when the user has granted
 * location (most accurate), otherwise from the city/country in Settings
 * (defaults to Mecca). Cached for a day; countdown recomputes every second
 * locally. Fails silently (timings stay null) — the UI simply doesn't render.
 */
export function usePrayerTimes(): PrayerSchedule {
  const city = useSettingsStore((s) => s.prayerCity)
  const country = useSettingsStore((s) => s.prayerCountry)
  const lat = useSettingsStore((s) => s.prayerLat)
  const lon = useSettingsStore((s) => s.prayerLon)
  const [timings, setTimings] = useState<Record<string, string> | null>(null)
  const [next, setNext] = useState<NextPrayer | null>(null)

  const usingCoords = lat != null && lon != null

  useEffect(() => {
    let active = true
    const key = usingCoords ? `prayer:coords:${lat!.toFixed(2)}:${lon!.toFixed(2)}` : `prayer:city:${city}:${country}`
    const cached = cacheGet<Record<string, string>>(key)
    if (cached) {
      setTimings(cached)
      return
    }
    const fetcher = usingCoords ? getTimingsByCoords(lat!, lon!) : getTimingsByCity(city, country)
    fetcher
      .then((t) => {
        if (!active || !t) return
        cacheSet(key, t, TTL.DAY)
        setTimings(t)
      })
      .catch(() => {
        /* silent — widget simply doesn't render */
      })
    return () => {
      active = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, country, lat, lon, usingCoords])

  useEffect(() => {
    if (!timings) return
    const update = () => setNext(computeNext(timings))
    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [timings])

  return { timings, next }
}
