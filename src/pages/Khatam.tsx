import { CalendarPlus, Play } from 'lucide-react'
import { useMemo, useState } from 'react'
import { NumberControl } from '@/components/controls'
import { MushafEdge } from '@/components/MushafEdge'
import { range } from '@/components/Related'
import { TodayPanel, useDay, usePortion } from '@/components/Today'
import { SectionTitle } from '@/components/ui'
import { colours } from '@/data/covers'
import { saveBlob } from '@/lib/download'
import { count, juzLabel, num } from '@/lib/i18n'
import { addDays, countPages, daysBetween, hasPage, portionFor, ramadan, type KhatamPlan } from '@/lib/khatam'
import { firstOn, juzPages } from '@/lib/pages'
import { Link, useLang } from '@/lib/router'
import { restartKhatam, startKhatam, stopKhatam, useKhatam } from '@/state/library'

const PACES = [7, 10, 15, 30, 60, 90]

/** Finishing the Quran: where you are, today's part, and the pace you chose. */
export function Khatam() {
  const { lang, t } = useLang()
  const day = useDay()
  const { pages, plan, khatamCount } = useKhatam()
  const portion = usePortion()
  const read = countPages(pages)
  const starts = plan ? daysBetween(day, plan.start) : 0
  return (
    <>
      <h1 className="mt-6 text-[1.75rem] font-semibold leading-tight sm:mt-10 sm:text-4xl">{t('khatamTitle')}</h1>
      <p className="mb-8 mt-3 max-w-[44rem] leading-relaxed text-soft">{t('khatamIntro')}</p>
      <div data-live>
        <MushafEdge pages={pages} read={read} className="h-36 sm:h-48" />
        <p className="text-lg font-medium">
          {t('pagesRead', { n: read })}
          {khatamCount > 0 && <span className="block text-[0.9375rem] font-normal text-soft">{khatamCount === 1 ? t('khatamCountOne') : t('khatamCount', { n: khatamCount })}</span>}
        </p>
        <div className="mt-8">
          {portion ? (
            <TodayPanel portion={portion} />
          ) : plan && starts > 0 ? (
            <p className="rounded-xl bg-raised p-6 text-xl font-semibold">{starts === 1 ? t('startsTomorrow') : t('startsIn', { n: count(starts, 'day', lang) })}</p>
          ) : (
            !plan && <Setup day={day} />
          )}
        </div>
        {plan && <Reminder plan={plan} day={day} />}
      </div>
      <section className="mt-12">
        <SectionTitle>{t('allJuz')}</SectionTitle>
        <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {range(1, 30).map((j) => {
            const [a, b] = juzPages(j)
            const all = range(a, b)
            const done = all.filter((p) => hasPage(pages, p)).length
            return (
              <li key={j}>
                <Link
                  to={`/juz/${j}`}
                  className={`${colours(firstOn(a)[0])} relative flex h-14 items-center justify-center overflow-hidden rounded-sm bg-raised tabular-nums hover:bg-pressed`}
                >
                  <span aria-hidden className="absolute inset-x-0 bottom-0 bg-tint" style={{ height: `${(done / all.length) * 100}%` }} />
                  <span aria-hidden className="relative font-medium">
                    {num(j, lang)}
                  </span>
                  <span className="sr-only">
                    {juzLabel(j, lang)}
                    {lang === 'ar' ? '، ' : ', '}
                    {t('juzPagesRead', { a: done, b: all.length })}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
        <p className="mt-4 text-sm leading-relaxed text-soft">{t('khatamHint')}</p>
      </section>
      {(read > 0 || plan) && <Endings hasPlan={!!plan} />}
    </>
  )
}

function Setup({ day }: { day: string }) {
  const { lang, t } = useLang()
  const pages = useKhatam((s) => s.pages)
  const coming = useMemo(() => ramadan(day), [day])
  const near = coming && daysBetween(day, coming.start) <= 60 ? coming : null
  const [choice, setChoice] = useState<number | 'ramadan' | 'other'>(near ? 'ramadan' : 30)
  const [other, setOther] = useState(40)
  const plan: KhatamPlan = choice === 'ramadan' && near ? near : { start: day, days: choice === 'other' ? other : Number(choice) || 30 }
  const size = (p: KhatamPlan) => {
    // A plan joined part-way has fewer days for the same pages.
    const first = portionFor(p, pages, p.start > day ? p.start : day)
    return first ? first.to - first.from + 1 : 0
  }
  const options: { value: number | 'ramadan' | 'other'; label: string; plan: KhatamPlan }[] = [
    ...(near ? [{ value: 'ramadan' as const, label: t('inRamadan'), plan: near }] : []),
    ...PACES.map((days) => ({ value: days, label: count(days, 'day', lang), plan: { start: day, days } })),
    { value: 'other', label: t('otherDays'), plan: { start: day, days: other } },
  ]
  const date = (d: string) => new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00Z`))
  return (
    <section aria-labelledby="pace">
      <h2 id="pace" className="mb-3 text-xl font-semibold sm:text-2xl">
        {t('chooseTime')}
      </h2>
      <div role="radiogroup" aria-labelledby="pace" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {options.map((o) => (
          <label key={o.value} className="option min-h-16 px-4">
            <input type="radio" name="pace" className="sr-only" checked={choice === o.value} onChange={() => setChoice(o.value)} />
            <span className="text-base font-medium">{o.label}</span>
            <span className="text-soft">{t('perDay', { n: count(size(o.plan), 'page', lang) })}</span>
          </label>
        ))}
      </div>
      {choice === 'other' && (
        <div className="mt-4 max-w-xs">
          <NumberControl label={t('days')} value={other} min={3} max={365} onChange={setOther} digits={(s) => num(s, lang)} />
        </div>
      )}
      {choice === 'ramadan' && near && near.start > day && <p className="mt-4 text-[0.9375rem] leading-relaxed text-soft">{t('moonNote', { d: date(near.start) })}</p>}
      <button className="btn-action mt-5 min-h-12 px-8" onClick={() => startKhatam(plan)}>
        <Play size={18} fill="currentColor" />
        {t('startKhatam')}
      </button>
    </section>
  )
}

/** The listener's own calendar does the reminding: no account, no server. */
function Reminder({ plan, day }: { plan: KhatamPlan; day: string }) {
  const { lang, t } = useLang()
  const [time, setTime] = useState('20:30')
  const add = () => {
    const from = plan.start > day ? plan.start : day
    const left = Math.max(1, daysBetween(from, addDays(plan.start, plan.days)))
    const stamp = `${from.replace(/-/g, '')}T${time.replace(':', '')}00`
    const text = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Tilawah//Khatam//EN',
      'BEGIN:VEVENT',
      `UID:khatam-${plan.start}-${plan.days}@quran.4ys.org`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
      `DTSTART:${stamp}`,
      'DURATION:PT30M',
      `RRULE:FREQ=DAILY;COUNT=${left}`,
      `SUMMARY:${t('todaysPart')}`,
      `URL:https://quran.4ys.org${lang === 'ar' ? '/ar' : ''}/khatam`,
      `DESCRIPTION:https://quran.4ys.org${lang === 'ar' ? '/ar' : ''}/khatam`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${t('todaysPart')}`,
      'TRIGGER:PT0S',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n')
    saveBlob(new Blob([text], { type: 'text/calendar' }), 'tilawah-khatam.ics')
  }
  return (
    <section className="mt-10 max-w-[44rem]">
      <h2 className="text-xl font-semibold">{t('remindMe')}</h2>
      <p className="mt-1.5 leading-relaxed text-soft">{t('calendarNote')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-3">
          <span className="font-medium">{t('remindAt')}</span>
          <input type="time" required className="h-12 rounded-md border border-control bg-page px-3 text-base tabular-nums" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} />
        </label>
        <button className="btn-quiet min-h-12" onClick={add}>
          <CalendarPlus size={19} />
          {t('addCalendar')}
        </button>
      </div>
    </section>
  )
}

function Endings({ hasPlan }: { hasPlan: boolean }) {
  const { t } = useLang()
  const [confirming, setConfirming] = useState(false)
  return (
    <section className="mt-12 border-t border-line pt-6" data-live>
      {confirming ? (
        <>
          <p className="mb-3">{t('khatamConfirm')}</p>
          <div className="flex gap-3">
            <button
              className="btn-action"
              onClick={() => {
                restartKhatam()
                setConfirming(false)
              }}
            >
              {t('khatamRestart')}
            </button>
            <button className="btn-quiet" onClick={() => setConfirming(false)}>
              {t('close')}
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap gap-3">
          {hasPlan && (
            <button className="btn-quiet" onClick={stopKhatam}>
              {t('stopPlan')}
            </button>
          )}
          <button className="btn-quiet" onClick={() => setConfirming(true)}>
            {t('khatamRestart')}
          </button>
        </div>
      )}
    </section>
  )
}
