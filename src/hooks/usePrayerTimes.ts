import { useEffect, useState } from 'react'
import { useSettingsStore } from '@/store/settingsStore'
import { cacheGet, cacheSet, TTL } from '@/lib/cache'

const PRAYER_ORDER = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const

interface AladhanResponse {
  data?: { timings?: Record<string, string> }
}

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

/**
 * Optional prayer-times widget. Fetches daily timings from the free aladhan.com
 * API (no key) by city/country from settings, caches for a day, and recomputes
 * the countdown every second locally. Fails silently (returns null).
 */
export function usePrayerTimes(): NextPrayer | null {
  const city = useSettingsStore((s) => s.prayerCity)
  const country = useSettingsStore((s) => s.prayerCountry)
  const [timings, setTimings] = useState<Record<string, string> | null>(null)
  const [next, setNext] = useState<NextPrayer | null>(null)

  useEffect(() => {
    let active = true
    const key = `prayer:${city}:${country}`
    const cached = cacheGet<Record<string, string>>(key)
    if (cached) {
      setTimings(cached)
      return
    }
    const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(
      city,
    )}&country=${encodeURIComponent(country)}&method=2`
    fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<AladhanResponse>) : Promise.reject()))
      .then((json) => {
        if (!active) return
        const t = json.data?.timings
        if (t) {
          cacheSet(key, t, TTL.DAY)
          setTimings(t)
        }
      })
      .catch(() => {
        /* silent — widget simply doesn't render */
      })
    return () => {
      active = false
    }
  }, [city, country])

  useEffect(() => {
    if (!timings) return
    const update = () => setNext(computeNext(timings))
    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [timings])

  return next
}
