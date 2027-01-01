import { BookOpen, Check, Headphones } from 'lucide-react'
import { useEffect, useState } from 'react'
import { colours } from '@/data/covers'
import { count } from '@/lib/i18n'
import { countPages, dayOf, daysBetween, firstUnread, MINUTES_A_PAGE, portionFor, ramadan, surahsIn, unread, type Portion } from '@/lib/khatam'
import { firstOn } from '@/lib/pages'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { markPages, portionToday, unmarkPages, useKhatam } from '@/state/library'
import { useSettings } from '@/state/settings'
import { Cover, CoverName } from './Cover'
import { MushafEdge } from './MushafEdge'
import { surahName, usableNarration } from './rows'
import { say } from './ui'

/** The listener's calendar day; it moves on at midnight and when they come back. */
export function useDay(): string {
  const [day, setDay] = useState(() => dayOf(new Date()))
  useEffect(() => {
    const check = () => setDay(dayOf(new Date()))
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return day
}

export function usePortion(): Portion | null {
  const day = useDay()
  const plan = useKhatam((s) => s.plan)
  const today = useKhatam((s) => s.today)
  useEffect(() => void portionToday(day), [day, plan])
  return plan && today?.day === day ? today : null
}

/** What there is to do today, and the three ways to do it. */
export function TodayPanel({ portion }: { portion: Portion }) {
  const { lang, t } = useLang()
  const { pages, plan } = useKhatam()
  const day = useDay()
  const preferred = useSettings((s) => s.narrationId)
  const total = portion.to - portion.from + 1
  const open = unread(pages, portion.from, portion.to)
  const done = total - open.length
  const next = open[0]
  const [surah, ayah] = firstOn(next ?? portion.from)
  const names = surahsIn(portion.from, portion.to).map((s) => surahName(s, lang))
  const where = names.length > 2 ? [names[0], names[names.length - 1]] : names
  const left = plan ? plan.days - daysBetween(plan.start, day) : 0
  const comma = lang === 'ar' ? '، ' : ', '
  const time = t('listenTime', { a: Math.round(total * MINUTES_A_PAGE[0]), b: Math.round(total * MINUTES_A_PAGE[1]) })

  if (!next) {
    const onward = firstUnread(pages)
    return (
      <section aria-labelledby="today" className="rounded-xl bg-raised p-6 sm:p-8" data-today="done">
        <h2 id="today" className="flex items-center gap-3 text-xl font-semibold sm:text-2xl">
          <Check size={26} className="shrink-0 text-accent" />
          {t('partFinished')}
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {onward <= 604 && (
            <Link to={`/page/${onward}`} className="btn-quiet bg-page">
              {t('nextPart', { n: onward })}
            </Link>
          )}
          <button className="btn px-3 underline underline-offset-4" onClick={() => unmarkPages(portion.from, portion.to)}>
            {t('undo')}
          </button>
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="today" className={colours(surah)} data-today="open">
      <Cover surah={surah} moving={1} className="grid gap-4 rounded-xl p-6 sm:min-h-[20rem] sm:grid-cols-2 sm:items-end sm:p-10">
        <div className="w-full self-center [container-type:inline-size] sm:order-2">
          <CoverName surah={surah} most={34} />
        </div>
        <div className="min-w-0">
          <h2 id="today" className="text-3xl font-semibold leading-tight sm:text-4xl">
            {t('todaysPart')}
          </h2>
          <p className="mt-2 text-lg">
            {[portion.from === portion.to ? t('pageN', { n: portion.from }) : t('pagesFromTo', { a: portion.from, b: portion.to }), where.join(lang === 'ar' ? ' إلى ' : ' to ')].join(comma)}
          </p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed">
            {done > 0 ? t('partDone', { a: done, b: total }) : [time, total >= 5 && t('afterPrayer', { n: count(Math.ceil(total / 5), 'page', lang) })].filter(Boolean).join(comma)}
            {done === 0 && '.'}
          </p>
          <p className="text-[0.9375rem]">{left > 1 ? t('daysLeft', { n: left }) : left === 1 ? t('lastDay') : t('timeOver')}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link to={`/page/${next}`} className="on-cover min-h-12 px-6">
              <BookOpen size={19} />
              {t('readPart')}
            </Link>
            <button className="on-cover-quiet min-h-12 px-5" onClick={() => player.play(usableNarration(preferred, surah), surah, ayah)}>
              <Headphones size={19} />
              {t('listenPart')}
            </button>
            <button className="on-cover-quiet min-h-12 px-5" onClick={() => markPages(portion.from, portion.to) && say(t('khatamDone'))}>
              <Check size={19} />
              {t('finishPart')}
            </button>
          </div>
        </div>
      </Cover>
    </section>
  )
}

/** The Mushaf on the front page: how far it has come, or an invitation to begin. */
export function KhatamShelf() {
  const { lang, t } = useLang()
  const day = useDay()
  const { pages, plan } = useKhatam()
  const read = countPages(pages)
  const coming = ramadan(day)
  const until = coming ? daysBetween(day, coming.start) : 99
  const starts = plan ? daysBetween(day, plan.start) : 0
  const perDay = (days: number) => portionFor({ start: day, days }, pages, day)
  const size = (days: number) => {
    const p = perDay(days)
    return p ? p.to - p.from + 1 : 0
  }
  let line = t('khatamInvite')
  if (plan) line = starts > 1 ? t('startsIn', { n: count(starts, 'day', lang) }) : starts === 1 ? t('startsTomorrow') : t('pagesRead', { n: read })
  else if (coming && until > 0 && until <= 60) line = t('khatamRamadan', { n: count(until, 'day', lang), p: count(size(coming.days), 'page', lang) })
  else if (coming && until <= 0) line = t('khatamRamadanNow', { p: count(size(Math.max(1, coming.days + until)), 'page', lang) })
  return (
    <section className="mt-8 sm:mt-10" data-live aria-label={t('khatam')}>
      <Link to="/khatam" className="group block rounded-lg">
        <MushafEdge pages={pages} read={read} className="h-24 sm:h-28" />
        <span className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <span className="text-lg font-medium leading-relaxed">
            {line}
            {!plan && read > 0 && <span className="block text-[0.9375rem] font-normal text-soft">{t('pagesRead', { n: read })}</span>}
          </span>
          <span className="text-sm font-medium text-accent group-hover:underline">{plan ? t('khatam') : t('startKhatam')}</span>
        </span>
      </Link>
    </section>
  )
}
