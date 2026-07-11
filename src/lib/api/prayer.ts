import { useSettingsStore } from '@/store/settingsStore'
import { toast } from '@/store/toastStore'
import { tr } from '@/i18n'

const ALADHAN_BASE = 'https://api.aladhan.com/v1'

interface AladhanResponse {
  data?: { timings?: Record<string, string> }
}

export async function getTimingsByCoords(lat: number, lon: number): Promise<Record<string, string> | null> {
  const res = await fetch(`${ALADHAN_BASE}/timings?latitude=${lat}&longitude=${lon}&method=2`)
  if (!res.ok) return null
  const json = (await res.json()) as AladhanResponse
  return json.data?.timings ?? null
}

export async function getTimingsByCity(city: string, country: string): Promise<Record<string, string> | null> {
  const url = `${ALADHAN_BASE}/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=2`
  const res = await fetch(url)
  if (!res.ok) return null
  const json = (await res.json()) as AladhanResponse
  return json.data?.timings ?? null
}

interface ReverseGeocodeResponse {
  city?: string
  locality?: string
  countryName?: string
}

/** Best-effort: a nice "Cairo, Egypt" label for the coordinates. Never blocks the timings lookup. */
async function reverseGeocodeCity(lat: number, lon: number): Promise<{ city: string; country: string } | null> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
    )
    if (!res.ok) return null
    const json = (await res.json()) as ReverseGeocodeResponse
    const city = json.city || json.locality
    return city && json.countryName ? { city, country: json.countryName } : null
  } catch {
    return null
  }
}

/** Requests the browser's location once, then switches prayer-time lookups to coordinates. */
export function requestPrayerLocation(): void {
  if (!('geolocation' in navigator)) {
    toast.error(tr('prayer.locationUnsupported'))
    return
  }
  navigator.geolocation.getCurrentPosition(
    async ({ coords }) => {
      const place = await reverseGeocodeCity(coords.latitude, coords.longitude)
      useSettingsStore.getState().setPrayerCoords(coords.latitude, coords.longitude, place?.city, place?.country)
      toast.success(tr('prayer.locationUpdated'))
    },
    () => toast.error(tr('prayer.locationDenied')),
    { timeout: 10_000 },
  )
}
