import { MapPin } from 'lucide-react'
import { usePrayerTimes, PRAYER_ORDER } from '@/hooks/usePrayerTimes'
import { requestPrayerLocation } from '@/lib/api/prayer'
import { useSettingsStore } from '@/store/settingsStore'
import { toArabicIndic } from '@/lib/arabic'
import { useT, type TranslationKey } from '@/i18n'
import { cn } from '@/lib/cn'

/** Full 5-prayer schedule with a live countdown — visible on every screen size, not just desktop's sidebar. */
export function PrayerTimesCard() {
  const { timings, next } = usePrayerTimes()
  const city = useSettingsStore((s) => s.prayerCity)
  const lat = useSettingsStore((s) => s.prayerLat)
  const lang = useSettingsStore((s) => s.language)
  const t = useT()

  if (!timings) return null

  const num = (s: string) => (lang === 'ar' ? toArabicIndic(s) : s)

  return (
    <div className="mt-6 w-full max-w-md rounded-card bg-gradient-card p-4 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-primary">{t('prayer.title')}</p>
          {next && (
            <p className="truncate text-xs text-text-secondary">
              {t(`prayer.${next.name.toLowerCase()}` as TranslationKey)} {t('prayer.in')} {num(next.countdown)}
            </p>
          )}
        </div>
        <button
          onClick={requestPrayerLocation}
          className="flex shrink-0 items-center gap-1 rounded-pill border border-border-default px-2.5 py-1.5 text-xs text-text-muted transition-colors hover:border-primary hover:text-primary"
        >
          <MapPin size={12} />
          <span className="max-w-[90px] truncate">{lat != null ? city : t('prayer.useLocation')}</span>
        </button>
      </div>

      <div className="mt-3 grid grid-cols-5 gap-1 text-center">
        {PRAYER_ORDER.map((name) => (
          <div
            key={name}
            className={cn(
              'rounded-lg py-2 transition-colors',
              next?.name === name && 'bg-primary/15 ring-1 ring-inset ring-primary/25',
            )}
          >
            <p className={cn('text-[11px] font-medium', next?.name === name ? 'text-primary' : 'text-text-muted')}>
              {t(`prayer.${name.toLowerCase()}` as TranslationKey)}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-text-primary">{num((timings[name] ?? '--:--').slice(0, 5))}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
