import { useState } from 'react'
import { PrayerDialog } from '@/components/PrayerDialog'
import { TextControls } from '@/components/TextOptions'
import { Choices, Field } from '@/components/ui'
import type { Lang } from '@/lib/reciters'
import { href, navigate, useLang, useLocation } from '@/lib/router'
import { setSettings, useSettings, type ThemeMode } from '@/state/settings'

export function Settings() {
  const { lang, t } = useLang()
  const { path } = useLocation()
  const theme = useSettings((s) => s.themeMode)
  const place = useSettings((s) => s.place)
  const [editing, setEditing] = useState(false)

  const setLanguage = (language: Lang) => {
    setSettings({ language })
    void navigate(href(path, language), { replace: true, keepScroll: true })
  }

  return (
    <div className="max-w-3xl" data-live>
      <h1 className="mb-3 mt-6 text-[1.75rem] font-semibold sm:mt-10 sm:text-4xl">{t('settings')}</h1>
      <div className="settings">
        <Choices<Lang>
          name="language"
          label={t('language')}
          value={lang}
          options={[
            { value: 'en', label: 'English' },
            { value: 'ar', label: 'العربية' },
          ]}
          onChange={setLanguage}
        />
        <Choices<ThemeMode>
          name="theme"
          label={t('theme')}
          value={theme}
          options={[
            { value: 'system', label: t('system') },
            { value: 'light', label: t('light') },
            { value: 'dark', label: t('dark') },
          ]}
          onChange={(themeMode) => setSettings({ themeMode })}
        />
        <TextControls />
        <Field label={t('prayerLocation')}>
          <div className="flex items-center justify-between gap-4 sm:justify-start">
            <span className="text-soft">{place ? (place.label ?? t('yourLocation')) : t('notSet')}</span>
            <button className="btn-quiet" onClick={() => setEditing(true)}>
              {t('change')}
            </button>
          </div>
        </Field>
      </div>
      {editing && <PrayerDialog onClose={() => setEditing(false)} />}
    </div>
  )
}
