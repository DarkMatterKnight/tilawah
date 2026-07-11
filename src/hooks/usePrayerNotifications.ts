import { useEffect, useRef } from 'react'
import { useSettingsStore } from '@/store/settingsStore'
import { usePrayerTimes } from './usePrayerTimes'
import { useT, type TranslationKey } from '@/i18n'

/**
 * Fires a browser notification the moment a new prayer time begins.
 * Foreground-only — a static site has no server to push from once the tab
 * is closed, so this covers "app open in a background tab", not "app closed".
 */
export function usePrayerNotifications(): void {
  const enabled = useSettingsStore((s) => s.prayerNotifications)
  const { next } = usePrayerTimes()
  const t = useT()
  const lastSeen = useRef<string | null>(null)

  useEffect(() => {
    if (!enabled || !next || typeof Notification === 'undefined') return
    if (lastSeen.current && lastSeen.current !== next.name && Notification.permission === 'granted') {
      const justStarted = lastSeen.current
      new Notification(t(`prayer.${justStarted.toLowerCase()}` as TranslationKey), {
        body: t('prayer.notificationBody'),
        icon: '/icon-192.svg',
      })
    }
    lastSeen.current = next.name
  }, [next, enabled, t])
}
