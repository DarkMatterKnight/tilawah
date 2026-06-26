import { Moon } from 'lucide-react'
import { usePrayerTimes } from '@/hooks/usePrayerTimes'
import { useSettingsStore } from '@/store/settingsStore'

/** Compact "next prayer + countdown" widget for the sidebar footer. */
export function PrayerWidget() {
  const next = usePrayerTimes()
  const city = useSettingsStore((s) => s.prayerCity)
  if (!next) return null

  return (
    <div className="flex items-center gap-3 rounded-lg px-3 py-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-muted/30 text-primary">
        <Moon size={15} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium text-text-primary">
          {next.name} · {next.time}
        </p>
        <p className="truncate text-[11px] tabular-nums text-text-secondary">
          in {next.countdown} · {city}
        </p>
      </div>
    </div>
  )
}
