import { LocateFixed } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { num } from '@/lib/i18n'
import { fetchDay, locate, usePrayers, type Prayer } from '@/lib/prayer'
import { useLang } from '@/lib/router'
import { setSettings, useSettings } from '@/state/settings'
import { Dialog } from './ui'

export function PrayerDialog({ onClose }: { onClose: () => void }) {
  const { lang, t } = useLang()
  const place = useSettings((s) => s.place)
  const notify = useSettings((s) => s.prayerNotifications)
  const prayers = usePrayers()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')

  const findMe = async () => {
    setBusy(true)
    setProblem('')
    try {
      setSettings({ place: await locate(lang) })
    } catch {
      setProblem(t('locationDenied'))
    }
    setBusy(false)
  }

  const saveCity = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const city = String(form.get('city')).trim()
    const country = String(form.get('country')).trim()
    if (!city) return
    setBusy(true)
    setProblem('')
    try {
      const next = { label: city, city, country }
      if (await fetchDay(next)) setSettings({ place: next })
      else setProblem(t('cityNotFound'))
    } catch {
      setProblem(t('loadFailed'))
    }
    setBusy(false)
  }

  const toggleNotify = async (on: boolean) => {
    if (on && (!('Notification' in window) || (await Notification.requestPermission()) !== 'granted')) {
      return setProblem(t('notifyBlocked'))
    }
    setSettings({ prayerNotifications: on })
  }

  return (
    <Dialog title={t('prayerTimes')} onClose={onClose}>
      {prayers && place && (
        <section className="mb-7">
          <p className="mb-2 text-sm text-soft">{t('prayerTimesFor', { place: place.label ?? t('yourLocation') })}</p>
          <dl>
            {(Object.keys(prayers.day.times) as Prayer[]).map((p) => {
              const isNext = p === prayers.next.prayer
              return (
                <div key={p} className={`flex justify-between rounded-sm px-3 py-2.5 ${isNext ? 'bg-raised font-semibold' : ''}`}>
                  <dt>{t(p)}</dt>
                  <dd className="tabular-nums">{num(prayers.day.times[p], lang)}</dd>
                </div>
              )
            })}
          </dl>
          <label className="mt-3 flex cursor-pointer items-center gap-3 px-3 py-2 text-sm">
            <input type="checkbox" className="h-5 w-5" checked={notify} onChange={(e) => void toggleNotify(e.target.checked)} />
            {t('notifyPrayer')}
          </label>
        </section>
      )}
      <button className="btn-action w-full" onClick={() => void findMe()} disabled={busy}>
        <LocateFixed size={18} />
        {busy ? t('locating') : t('useLocation')}
      </button>
      <form className="mt-5 grid grid-cols-2 gap-3" onSubmit={(e) => void saveCity(e)}>
        <label className="text-sm font-medium">
          {t('city')}
          <input className="field mt-1.5" name="city" required autoComplete="address-level2" defaultValue={place?.city} />
        </label>
        <label className="text-sm font-medium">
          {t('country')}
          <input className="field mt-1.5" name="country" autoComplete="country-name" defaultValue={place?.country} />
        </label>
        <button className="btn-quiet col-span-2" disabled={busy}>
          {t('saveCity')}
        </button>
      </form>
      <p role="alert" className="mt-3 min-h-6 text-sm text-danger">
        {problem}
      </p>
    </Dialog>
  )
}
