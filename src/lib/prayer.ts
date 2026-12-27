import { useEffect, useState } from 'react'
import { useSettings, type Place } from '@/state/settings'
import type { Key } from './i18n'
import type { Lang } from './reciters'
import { read, write } from './storage'

const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const
export type Prayer = (typeof PRAYERS)[number] & Key

export interface Day {
  /** Clock times as HH:MM where the place is. */
  times: Record<Prayer, string>
  zone: string
}

interface Reply {
  data?: { timings?: Record<string, string>; meta?: { timezone?: string } }
}

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

/** The current date and time of day at the place, which may not be here. */
function nowIn(zone: string | undefined): { date: string; seconds: number } {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(new Date())
  const v = Object.fromEntries(parts.map((p) => [p.type, Number(p.value)]))
  return {
    date: `${String(v.day).padStart(2, '0')}-${String(v.month).padStart(2, '0')}-${v.year}`,
    seconds: v.hour * 3600 + v.minute * 60 + v.second,
  }
}

/** Returns null when the place is unknown; throws when the service is down. */
export async function fetchDay(place: Place): Promise<Day | null> {
  const known = read<string>(`prayer-zone:${placeKey(place)}`) ?? undefined
  const { date } = nowIn(known)
  const key = `prayer-day:${placeKey(place)}:${date}`
  const saved = read<Day>(key)
  if (saved) return saved
  const url =
    place.lat != null && place.lon != null
      ? `https://api.aladhan.com/v1/timings/${date}?latitude=${place.lat}&longitude=${place.lon}`
      : `https://api.aladhan.com/v1/timingsByCity/${date}?city=${encodeURIComponent(place.city ?? '')}&country=${encodeURIComponent(place.country ?? '')}`
  const res = await fetch(url)
  if (res.status === 400 || res.status === 404) return null
  if (!res.ok) throw new Error(`Prayer times: ${res.status}`)
  const { data } = (await res.json()) as Reply
  if (!data?.timings || !data.meta?.timezone) return null
  const day: Day = {
    times: Object.fromEntries(PRAYERS.map((p) => [p, data.timings![p].slice(0, 5)])) as Day['times'],
    zone: data.meta.timezone,
  }
  write(key, day, 2 * 86_400_000)
  write(`prayer-zone:${placeKey(place)}`, day.zone)
  return day
}

const placeKey = (p: Place) => (p.lat != null ? `${p.lat.toFixed(2)},${p.lon!.toFixed(2)}` : `${p.city},${p.country}`.toLowerCase())

export interface Next {
  prayer: Prayer
  /** Whole minutes until it begins. */
  inMinutes: number
}

export function nextPrayer(day: Day): Next {
  const now = nowIn(day.zone).seconds / 60
  const today = PRAYERS.find((p) => minutes(day.times[p]) > now)
  return today
    ? { prayer: today, inMinutes: Math.ceil(minutes(day.times[today]) - now) }
    : { prayer: 'Fajr', inMinutes: Math.ceil(minutes(day.times.Fajr) + 1440 - now) }
}

/** Today's times for the saved place, kept current while the page is open. */
export function usePrayers(): { day: Day; next: Next } | null {
  const place = useSettings((s) => s.place)
  const [state, setState] = useState<{ day: Day; next: Next } | null>(null)
  useEffect(() => {
    if (!place) return setState(null)
    let stale = false
    const update = () =>
      fetchDay(place)
        .then((day) => !stale && setState(day && { day, next: nextPrayer(day) }))
        .catch(() => {}) // the greeting simply appears without a prayer time
    void update()
    const timer = setInterval(update, 20_000)
    return () => {
      stale = true
      clearInterval(timer)
    }
  }, [place])
  return state
}

export async function locate(lang: Lang): Promise<Place> {
  const { coords } = await new Promise<GeolocationPosition>((ok, fail) =>
    navigator.geolocation.getCurrentPosition(ok, fail, { timeout: 10_000, maximumAge: 3_600_000 }),
  )
  const place: Place = { label: null, lat: coords.latitude, lon: coords.longitude }
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${place.lat}&longitude=${place.lon}&localityLanguage=${lang}`,
    )
    const reply = (await res.json()) as { city?: string; locality?: string }
    place.label = reply.city || reply.locality || null
  } catch {
    // The times work without a city name.
  }
  return place
}
