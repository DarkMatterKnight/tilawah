import { Pause, Play } from 'lucide-react'
import { lazy, Suspense, useMemo, useState, type ReactNode } from 'react'
import { Cover, CoverName } from '@/components/Cover'
import { Learn, Passages } from '@/components/Related'
import { SurahCard, surahName, usableNarration } from '@/components/rows'
import { KhatamShelf, TodayPanel, usePortion } from '@/components/Today'
import { Name, Portrait, SectionTitle } from '@/components/ui'
import { AL_KAHF, DAILY, dailyFor, FRIDAY } from '@/data/daily'
import { getSurah, POPULAR_SURAHS } from '@/data/surahs'
import { num } from '@/lib/i18n'
import { usePrayers } from '@/lib/prayer'
import { findNarration, useReciters, WELL_KNOWN } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { getContinue, type HistoryEntry } from '@/state/library'
import { useSettings } from '@/state/settings'

const PrayerDialog = lazy(() => import('@/components/PrayerDialog').then((m) => ({ default: m.PrayerDialog })))

export function Home() {
  const { t } = useLang()
  return (
    <>
      <div className="mb-5 mt-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-1 sm:mt-10">
        <h1 className="text-[1.75rem] font-semibold leading-tight sm:text-4xl">{t('homeTitle')}</h1>
        <PrayerLine />
      </div>
      <First />
      <KhatamShelf />
      <Covers title={t('popularSurahs')} surahs={POPULAR_SURAHS} action={<SeeAll to="/surahs" />} />
      <WellKnown />
      <Passages />
      <Learn />
      <Covers title={t('shortSurahs')} surahs={SHORT_SURAHS} />
    </>
  )
}

const SHORT_SURAHS = [93, 94, 95, 97, 99, 103, 108, 109, 110, 112, 113, 114]

function Covers({ title, surahs, action }: { title: string; surahs: readonly number[]; action?: ReactNode }) {
  return (
    <section className="mt-10 sm:mt-14">
      <SectionTitle action={action}>{title}</SectionTitle>
      <ul className="rail">
        {surahs.map((n) => (
          <SurahCard key={n} surah={getSurah(n)!} />
        ))}
      </ul>
    </section>
  )
}

function SeeAll({ to }: { to: string }) {
  const { t } = useLang()
  return (
    <Link to={to} className="-me-3 inline-flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-accent hover:bg-raised">
      {t('seeAll')}
    </Link>
  )
}

/** Today's part comes first while there is one; otherwise something to play. */
function First() {
  const portion = usePortion()
  return portion ? <TodayPanel portion={portion} /> : <PlayPanel />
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
      {open && (
        <Suspense fallback={null}>
          <PrayerDialog onClose={() => setOpen(false)} />
        </Suspense>
      )}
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
  const style = found.narration.style?.en === 'Murattal' ? '' : found.narration.style?.[lang]
  const by = [found.reciter.name[lang], style].filter(Boolean).join(lang === 'ar' ? '، ' : ', ')
  const line = started || offer.kind === 'continue' ? 'recitedBy' : offer.kind === 'friday' ? 'fridayBy' : 'todayBy'

  const press = () => {
    if (started) player.toggle()
    else if (offer.kind === 'continue') player.continueFrom(saved!)
    else player.play(offer.narrationId, offer.surah)
  }

  return (
    <section data-live aria-labelledby="offer">
      <Cover
        surah={surah.number}
        moving={1}
        className="grid min-h-[21rem] grid-rows-[1fr_auto] gap-2 rounded-xl p-6 sm:min-h-[21rem] sm:grid-cols-2 sm:grid-rows-1 sm:items-end sm:p-10"
      >
        <div className="w-full self-center [container-type:inline-size] sm:order-2">
          <CoverName surah={surah.number} most={38} />
        </div>
        <div className="min-w-0">
          <h2 id="offer" className="text-3xl font-semibold leading-tight sm:text-4xl">
            {t('surahN', { name: surahName(surah, lang) })}
          </h2>
          <p className="mt-2 leading-relaxed">
            <Name>{t(line, { name: by })}</Name>
          </p>
          <div className="mt-5 flex flex-wrap gap-3 sm:mt-7">
            <button className="on-cover min-h-12 px-6" onClick={press}>
              {active ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
              {active ? t('pause') : ayah > 0 ? t('fromVerse', { n: ayah }) : t(started || offer.kind === 'continue' ? 'continue' : 'play')}
            </button>
            <Link to={`/surah/${surah.number}${started ? '' : `?n=${offer.narrationId}`}`} className="on-cover-quiet min-h-12 px-5">
              {t('readAlong')}
            </Link>
          </div>
        </div>
      </Cover>
    </section>
  )
}

function WellKnown() {
  const { lang, t } = useLang()
  const list = useReciters((s) => s.list)
  const shown = WELL_KNOWN.slice(0, 12).flatMap((id) => list.find((r) => r.id === id) ?? [])
  return (
    <section className="mt-10 sm:mt-14">
      <SectionTitle action={<SeeAll to="/reciters" />}>{t('reciters')}</SectionTitle>
      <ul className="-mx-2 grid grid-cols-3 gap-y-3 sm:grid-cols-4 md:grid-cols-6">
        {shown.map((r, i) => (
          <li key={r.id} className={i >= 6 ? 'hidden sm:block' : ''}>
            <Link to={`/reciter/${r.id}`} className="flex h-full flex-col items-center gap-2 rounded-md px-1 py-3 text-center hover:bg-raised">
              <Portrait reciter={r} size="md" />
              <span className="text-sm leading-snug [text-wrap:balance]">
                <Name>{r.name[lang]}</Name>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
