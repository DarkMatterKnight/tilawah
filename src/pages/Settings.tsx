import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import {
  useSettingsStore,
  type TextView,
  type ThemeMode,
  type DarkTheme,
  type Accent,
} from '@/store/settingsStore'
import type { PlaybackRate } from '@/types'
import { useT } from '@/i18n'
import { useSeo } from '@/lib/seo'
import { cn } from '@/lib/cn'

const RATES: PlaybackRate[] = [0.75, 1, 1.25, 1.5]
const ACCENT_SWATCH: Record<Accent, string> = { emerald: '#1DB88A', gold: '#C9A84C', blue: '#388EE6' }

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-pill border border-border-subtle bg-bg-base p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 whitespace-nowrap rounded-pill px-3 py-2 text-sm font-medium transition-colors',
            value === o.value ? 'bg-primary text-on-accent shadow-glow-green' : 'text-text-secondary hover:text-text-primary',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 border-t border-border-subtle pt-6 first:border-t-0 first:pt-0">
      <p className="text-sm font-semibold text-text-primary">{label}</p>
      {children}
    </div>
  )
}

export default function Settings() {
  const s = useSettingsStore()
  const t = useT()
  const navigate = useNavigate()
  useSeo({ path: '/settings', title: t('settings.title') })

  const TEXT_VIEWS: { value: TextView; label: string }[] = [
    { value: 'arabic', label: t('player.arabic') },
    { value: 'both', label: t('player.both') },
    { value: 'translation', label: t('player.translation') },
  ]
  const DARK_THEMES: { value: DarkTheme; label: string }[] = [
    { value: 'midnight', label: t('settings.themeMidnight') },
    { value: 'charcoal', label: t('settings.themeCharcoal') },
    { value: 'warm', label: t('settings.themeWarm') },
  ]
  const ACCENTS: { value: Accent; label: string }[] = [
    { value: 'emerald', label: t('settings.accentEmerald') },
    { value: 'gold', label: t('settings.accentGold') },
    { value: 'blue', label: t('settings.accentBlue') },
  ]

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-8">
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-border-default text-text-secondary transition-colors hover:text-text-primary rtl:rotate-180"
        >
          <ChevronLeft size={18} />
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-text-primary">{t('settings.title')}</h1>
      </div>

      <div className="space-y-6 rounded-modal border border-border-subtle bg-bg-surface p-6">
        <Row label={t('settings.language')}>
          <Segmented
            options={[
              { value: 'en', label: 'English' },
              { value: 'ar', label: 'العربية' },
            ]}
            value={s.language}
            onChange={s.setLanguage}
          />
        </Row>

        <Row label={t('settings.themeMode')}>
          <Segmented
            options={
              [
                { value: 'system', label: t('settings.system') },
                { value: 'light', label: t('settings.light') },
                { value: 'dark', label: t('settings.dark') },
              ] as { value: ThemeMode; label: string }[]
            }
            value={s.themeMode}
            onChange={s.setThemeMode}
          />
        </Row>

        {s.themeMode !== 'light' && (
          <Row label={t('settings.darkStyle')}>
            <Segmented options={DARK_THEMES} value={s.darkTheme} onChange={s.setDarkTheme} />
          </Row>
        )}

        <Row label={t('settings.accent')}>
          <div className="flex flex-wrap gap-3">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                onClick={() => s.setAccent(a.value)}
                className={cn(
                  'flex items-center gap-2 rounded-pill border px-4 py-2 text-sm font-medium transition-colors',
                  s.accent === a.value ? 'border-primary text-text-primary' : 'border-border-default text-text-secondary hover:text-text-primary',
                )}
              >
                <span className="h-4 w-4 rounded-full" style={{ background: ACCENT_SWATCH[a.value] }} />
                {a.label}
              </button>
            ))}
          </div>
        </Row>

        <Row label={t('settings.textDisplay')}>
          <Segmented options={TEXT_VIEWS} value={s.textView} onChange={s.setTextView} />
        </Row>

        <Row label={t('settings.arabicSize', { n: Math.round(s.arabicFontScale * 100) })}>
          <input
            type="range"
            min={0.8}
            max={1.8}
            step={0.1}
            value={s.arabicFontScale}
            onChange={(e) => s.setArabicFontScale(Number(e.target.value))}
            className="w-full accent-primary"
            aria-label={t('settings.arabicSize', { n: Math.round(s.arabicFontScale * 100) })}
          />
        </Row>

        <Row label={t('settings.tajweed')}>
          <button
            onClick={() => s.setTajweed(!s.tajweed)}
            className={cn(
              'relative h-7 w-12 rounded-pill border transition-colors',
              s.tajweed ? 'border-primary bg-primary' : 'border-border-strong bg-bg-elevated',
            )}
            role="switch"
            aria-checked={s.tajweed}
            aria-label={t('settings.tajweed')}
          >
            <span
              className={cn(
                'absolute top-[3px] h-5 w-5 rounded-full bg-white shadow-md transition-transform',
                s.tajweed ? 'translate-x-[22px] rtl:-translate-x-[22px]' : 'translate-x-0.5 rtl:-translate-x-0.5',
              )}
            />
          </button>
        </Row>

        <Row label={t('settings.defaultSpeed')}>
          <Segmented options={RATES.map((r) => ({ value: r, label: `${r}×` }))} value={s.defaultPlaybackRate} onChange={s.setDefaultPlaybackRate} />
        </Row>

        <Row label={t('settings.prayerLocation')}>
          <div className="grid grid-cols-2 gap-2">
            <input
              value={s.prayerCity}
              onChange={(e) => s.setPrayerLocation(e.target.value, s.prayerCountry)}
              placeholder={t('settings.city')}
              className="rounded-lg border border-border-default bg-bg-base px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
              aria-label={t('settings.city')}
            />
            <input
              value={s.prayerCountry}
              onChange={(e) => s.setPrayerLocation(s.prayerCity, e.target.value)}
              placeholder={t('settings.country')}
              className="rounded-lg border border-border-default bg-bg-base px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
              aria-label={t('settings.country')}
            />
          </div>
        </Row>
      </div>

      <p className="mt-6 px-2 text-xs leading-relaxed text-text-muted">{t('settings.about')}</p>
    </div>
  )
}
