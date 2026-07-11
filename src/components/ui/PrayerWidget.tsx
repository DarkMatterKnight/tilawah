import { Moon } from 'lucide-react'
import { usePrayerTimes } from '@/hooks/usePrayerTimes'
import { useSettingsStore } from '@/store/settingsStore'
import { useT, type TranslationKey } from '@/i18n'
import { toArabicIndic } from '@/lib/arabic'

/** Compact "next prayer + countdown" widget for the sidebar footer. */
export function PrayerWidget() {
  const { next } = usePrayerTimes()
  const city = useSettingsStore((s) => s.prayerCity)
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  if (!next) return null

  const num = (s: string) => (lang === 'ar' ? toArabicIndic(s) : s)
  const name = t(`prayer.${next.name.toLowerCase()}` as TranslationKey)

  return (
    <div className="flex items-center gap-3 rounded-lg px-3 py-2">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-muted/30 text-primary">
        <Moon size={15} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-text-primary">
          {name} · {num(next.time)}
        </p>
        <p className="truncate text-[11px] tabular-nums text-text-secondary">
          {t('prayer.in')} {num(next.countdown)} · {city}
        </p>
      </div>
    </div>
  )
}
