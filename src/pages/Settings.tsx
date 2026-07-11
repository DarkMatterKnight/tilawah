import { useNavigate } from 'react-router-dom'
import { ChevronLeft, MapPin } from 'lucide-react'
import { useSettingsStore, type TextView, type Identity } from '@/store/settingsStore'
import { requestPrayerLocation } from '@/lib/api/prayer'
import { toast } from '@/store/toastStore'
import { Coachmark } from '@/components/ui/Coachmark'
import { useCoachTip } from '@/hooks/useCoachTip'
import type { PlaybackRate } from '@/types'
import { useT, tr } from '@/i18n'
import { useSeo } from '@/lib/seo'
import { cn } from '@/lib/cn'

const RATES: PlaybackRate[] = [0.75, 1, 1.25, 1.5]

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
  const identityTip = useCoachTip('identity')
  useSeo({ path: '/settings', title: t('settings.title') })

  const TEXT_VIEWS: { value: TextView; label: string }[] = [
    { value: 'arabic', label: t('player.arabic') },
    { value: 'both', label: t('player.both') },
    { value: 'translation', label: t('player.translation') },
  ]
  const IDENTITIES: { value: Identity; label: string }[] = [
    { value: 'auto', label: t('settings.identityAuto') },
    { value: 'manuscript', label: t('settings.identityManuscript') },
    { value: 'muqarnas', label: t('settings.identityMuqarnas') },
    { value: 'nightVigil', label: t('settings.identityNightVigil') },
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

        <Row label={t('settings.identity')}>
          <div className="relative">
            <Segmented
              options={IDENTITIES}
              value={s.identity}
              onChange={(v) => {
                s.setIdentity(v)
                // Full reload, not a live swap — Safari can leave safe-area/viewport
                // metrics stale after a style shift this big without a real navigation.
                window.location.reload()
              }}
            />
            <Coachmark
              show={identityTip.show}
              message={t('onboarding.identityTip')}
              onDismiss={identityTip.gotIt}
              onSkip={identityTip.skip}
              className="absolute start-0 top-full z-50 mt-2"
            />
          </div>
          <p className="text-xs text-text-muted">{t('settings.identityNote')}</p>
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
          <Segmented
            options={[
              { value: 'on', label: t('common.on') },
              { value: 'off', label: t('common.off') },
            ]}
            value={s.tajweed ? 'on' : 'off'}
            onChange={(v) => s.setTajweed(v === 'on')}
          />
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
          <button
            onClick={requestPrayerLocation}
            className="flex items-center gap-1.5 text-xs font-medium text-primary hover:text-primary-dim"
          >
            <MapPin size={13} /> {t('prayer.useLocation')}
          </button>
        </Row>

        <Row label={t('prayer.notifications')}>
          <Segmented
            options={[
              { value: 'on', label: t('common.on') },
              { value: 'off', label: t('common.off') },
            ]}
            value={s.prayerNotifications ? 'on' : 'off'}
            onChange={(v) => {
              if (v === 'off' || typeof Notification === 'undefined') {
                s.setPrayerNotifications(false)
                return
              }
              Notification.requestPermission().then((perm) => {
                if (perm === 'granted') s.setPrayerNotifications(true)
                else toast.error(tr('prayer.notificationsDenied'))
              })
            }}
          />
        </Row>
      </div>

      <p className="mt-6 px-2 text-xs leading-relaxed text-text-muted">{t('settings.about')}</p>
    </div>
  )
}
