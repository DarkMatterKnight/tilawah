import { Pause, Play } from 'lucide-react'
import { useMemo, useState } from 'react'
import { PrayerDialog } from '@/components/PrayerDialog'
import { listClass, SurahRow, surahName, usableNarration } from '@/components/rows'
import { Portrait, SectionTitle } from '@/components/ui'
import { AL_KAHF, DAILY, dailyFor, FRIDAY } from '@/data/daily'
import { getSurah, POPULAR_SURAHS } from '@/data/surahs'
import { num } from '@/lib/i18n'
import { usePrayers } from '@/lib/prayer'
import { findNarration, narrationLabel, useReciters, WELL_KNOWN } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { getContinue, type HistoryEntry } from '@/state/library'
import { useSettings } from '@/state/settings'

export function Home() {
  const { t } = useLang()
  return (
    <>
      <div className="mb-5 mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-1 sm:mt-10">
        <h1 className="text-[1.75rem] font-semibold leading-tight sm:text-4xl">{t('homeTitle')}</h1>
        <PrayerLine />
      </div>
      <PlayPanel />
      <WellKnown />
      <section className="mt-12">
        <SectionTitle action={<SeeAll to="/surahs" />}>{t('surahs')}</SectionTitle>
        <ul className={listClass}>
          {POPULAR_SURAHS.map((n) => (
            <SurahRow key={n} surah={getSurah(n)!} />
          ))}
        </ul>
      </section>
    </>
  )
}

function SeeAll({ to }: { to: string }) {
  const { t } = useLang()
  return (
    <Link to={to} className="-me-3 inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-action hover:bg-raised">
      {t('seeAll')}
    </Link>
  )
}

function PrayerLine() {
  const { lang, t } = useLang()
  const [open, setOpen] = useState(false)
  const prayers = usePrayers()
  const place = useSettings((s) => s.place)
  let text = t('setLocation')
  if (place) {
    text = t('prayerTimes')
    if (prayers) {
      const { prayer, inMinutes } = prayers.next
      const h = Math.floor(inMinutes / 60)
      const m = inMinutes % 60
      const time = lang === 'ar' ? [h && `${h} س`, m && `${m} د`] : [h && `${h} h`, m && `${m} min`]
      text = t('nextPrayer', { prayer: t(prayer), time: num(time.filter(Boolean).join(' '), lang) })
    }
  }
  return (
    <p data-live className="flex min-h-11 flex-wrap items-center gap-x-2 text-[0.9375rem] text-soft">
      <span>{t('greeting')}</span>
      <button
        className="min-h-11 text-start font-medium text-ink underline decoration-line decoration-2 underline-offset-4 hover:decoration-current"
        onClick={() => setOpen(true)}
      >
        {text}
      </button>
      {open && <PrayerDialog onClose={() => setOpen(false)} />}
    </p>
  )
}

/** One clear thing to play: where you left off, or today's recitation. */
function PlayPanel() {
  const { lang, t } = useLang()
  const preferred = useSettings((s) => s.narrationId)
  const [saved] = useState<HistoryEntry | null>(() => (typeof window === 'undefined' ? null : getContinue()))
  const offer = useMemo(() => {
    if (saved && findNarration(saved.moshafId)?.narration.surahs.includes(saved.surahNumber)) {
      return { kind: 'continue' as const, surah: saved.surahNumber, narrationId: saved.moshafId }
    }
    if (typeof window === 'undefined') return { kind: 'today' as const, surah: DAILY[0][0], narrationId: DAILY[0][1] }
    const now = new Date()
    if (now.getDay() === FRIDAY) return { kind: 'friday' as const, surah: AL_KAHF, narrationId: usableNarration(preferred, AL_KAHF) }
    const [surah, narrationId] = dailyFor(now)
    return { kind: 'today' as const, surah, narrationId }
    // The offer is chosen once per visit so it doesn't change under the finger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const live = usePlayer((s) => s.surah)
  const liveNarration = usePlayer((s) => s.narrationId)
  const status = usePlayer((s) => s.status)
  const liveAyah = usePlayer((s) => s.ayah)
  const started = status !== 'idle'
  const surah = getSurah(started ? live : offer.surah)!
  const found = findNarration(started ? liveNarration : offer.narrationId)
  if (!found) return null
  const active = status === 'playing' || status === 'loading'
  const ayah = started ? liveAyah : offer.kind === 'continue' ? (saved?.ayah ?? 0) : 0
  const title = started || offer.kind === 'continue' ? t('continueTitle') : offer.kind === 'friday' ? t('fridayTitle') : t('todayTitle')

  const press = () => {
    if (started) player.toggle()
    else if (offer.kind === 'continue') player.continueFrom(saved!)
    else player.play(offer.narrationId, offer.surah)
  }

  return (
    <section className="overflow-hidden rounded-lg bg-panel text-on-panel">
      <div
        data-live
        className="grid min-h-[20rem] grid-rows-[1fr_auto] gap-6 p-6 sm:min-h-[20rem] sm:grid-cols-[1fr_auto] sm:grid-rows-1 sm:items-end sm:p-10"
      >
        <p
          lang="ar"
          dir="rtl"
          aria-hidden={lang === 'en'}
          className="self-center justify-self-center whitespace-nowrap font-quran text-[clamp(4.25rem,22vw,6.5rem)] leading-[1.7] sm:order-2 sm:text-[8.5rem] sm:leading-[1.5]"
        >
          {surah.nameArabic}
        </p>
        <div className="min-w-0">
          <h2 className="text-[0.9375rem] text-on-panel-soft">{title}</h2>
          <p className="mt-1 text-2xl font-semibold sm:text-3xl">{t('surahN', { name: surahName(surah, lang) })}</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-on-panel-soft">
            {found.reciter.name[lang]}
            {found.narration.style?.en !== 'Murattal' && <>{lang === 'ar' ? '، ' : ', '}{narrationLabel(found.narration, lang)}</>}
            {ayah > 0 && (
              <>
                <br />
                {t('fromVerse', { n: ayah })}
              </>
            )}
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              className="btn bg-on-panel px-7 text-panel hover:bg-on-panel-soft"
              onClick={press}
            >
              {active ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              {t(active ? 'pause' : started || offer.kind === 'continue' ? 'continue' : 'play')}
            </button>
            <Link
              to={`/surah/${surah.number}${started ? '' : `?n=${offer.narrationId}`}`}
              className="btn text-on-panel ring-1 ring-inset ring-on-panel-soft hover:bg-on-panel hover:text-panel"
            >
              {t('readAlong')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function WellKnown() {
  const { lang, t } = useLang()
  const list = useReciters((s) => s.list)
  const shown = WELL_KNOWN.slice(0, 12).flatMap((id) => list.find((r) => r.id === id) ?? [])
  return (
    <section className="mt-12">
      <SectionTitle action={<SeeAll to="/reciters" />}>{t('reciters')}</SectionTitle>
      <ul className="-mx-2 grid grid-cols-3 gap-y-3 sm:grid-cols-4 md:grid-cols-6">
        {shown.map((r, i) => (
          <li key={r.id} className={i >= 6 ? 'hidden sm:block' : ''}>
            <Link to={`/reciter/${r.id}`} className="flex h-full flex-col items-center gap-2 rounded-md px-1 py-3 text-center hover:bg-raised">
              <Portrait reciter={r} size="md" />
              <span className="text-sm leading-snug">{r.name[lang]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
