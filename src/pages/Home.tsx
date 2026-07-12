import { useEffect, useMemo, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Mic2, Shuffle, Play, Flame } from 'lucide-react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { POPULAR_SURAH_NUMBERS, getSurah, surahStartingJuz } from '@/data/surahs'
import { FEATURED_RECITERS } from '@/data/featuredReciters'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getContinueListening, getRecentlyPlayed, usePlayerStore } from '@/store/playerStore'
import { playSurahWithReciter } from '@/lib/playback'
import { useScrollReveal } from '@/hooks/useScrollReveal'
import { Section, HScroll } from '@/components/ui/Section'
import { ReciterCard } from '@/components/cards/ReciterCard'
import { SurahCard } from '@/components/cards/SurahCard'
import { ReciterCardSkeleton } from '@/components/ui/Skeleton'
import { ArabescCorner } from '@/components/ui/ArabescDivider'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { FamousSection } from '@/components/sections/FamousSection'
import { KahfFridayBanner } from '@/components/sections/KahfFridayBanner'
import { KhatamProgress } from '@/components/sections/KhatamProgress'
import { PrayerTimesCard } from '@/components/sections/PrayerTimesCard'
import { toArabicIndic } from '@/lib/arabic'
import { useSeo } from '@/lib/seo'
import { useT } from '@/i18n'
import type { Reciter } from '@/types'

function HomeHero() {
  const navigate = useNavigate()
  const t = useT()
  const scope = useRef<HTMLDivElement>(null)
  const randomSurah = () => navigate(`/surah/${1 + Math.floor(Math.random() * 114)}`)

  // A single entrance moment for the page's thesis statement — headline,
  // subtext, then the two actions — not a per-element gimmick.
  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      gsap
        .timeline()
        .from('.hero-headline', { opacity: 0, y: 16, duration: 0.6, ease: 'power2.out' })
        .from('.hero-sub', { opacity: 0, y: 12, duration: 0.5, ease: 'power2.out' }, '-=0.35')
        .from('.hero-cta', { opacity: 0, y: 10, duration: 0.4, stagger: 0.08, ease: 'power2.out' }, '-=0.3')
    },
    { scope },
  )

  return (
    <div ref={scope} className="relative overflow-hidden rounded-modal bg-gradient-hero px-6 py-12 sm:px-10 sm:py-16">
      <ArabescCorner className="absolute -right-6 -top-6 h-44 w-44 opacity-[0.08]" />
      <div className="relative max-w-2xl">
        <h1 dir="rtl" className="hero-headline font-naskh text-4xl leading-tight text-text-primary sm:text-5xl">
          اسمع القرآن الكريم
        </h1>
        <p className="hero-sub mt-4 max-w-lg text-sm text-text-secondary sm:text-base">{t('home.heroSubtitle')}</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/reciters"
            className="hero-cta flex items-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
          >
            <Mic2 size={18} /> {t('home.browseReciters')}
          </Link>
          <button
            onClick={randomSurah}
            className="hero-cta flex items-center gap-2 rounded-pill border border-border-strong px-6 py-3 text-sm font-semibold text-text-primary transition-colors hover:border-primary hover:text-primary"
          >
            <Shuffle size={18} /> {t('home.randomSurah')}
          </button>
        </div>
      </div>
    </div>
  )
}

// ponytail: streak resets hard at local midnight — no timezone/grace-window
// handling. Good enough for a motivational nudge, not an attendance ledger.
function computeStreak(entries: { ts: number }[]): number {
  const days = new Set(entries.map((e) => new Date(e.ts).toDateString()))
  const cursor = new Date()
  if (!days.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(cursor.toDateString())) {
    streak++
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

function ContinueListeningCard({ reciters }: { reciters: Reciter[] }) {
  const t = useT()
  const entry = useMemo(() => getContinueListening(), [])
  const streak = useMemo(() => computeStreak(getRecentlyPlayed()), [])
  if (!entry) return null
  const surah = getSurah(entry.surahNumber)
  const reciter = findReciterById(reciters, entry.reciterId)
  if (!surah || !reciter) return null
  const moshaf = reciter.moshaf.find((m) => m.id === entry.moshafId)

  return (
    <button
      onClick={() => playSurahWithReciter(surah, reciter, moshaf, { startAt: entry.position })}
      className="group flex items-center gap-4 rounded-card bg-gradient-card p-4 text-left shadow-card transition-shadow hover:shadow-card-hover"
    >
      <div className="relative shrink-0">
        <SurahArtwork surahNumber={surah.number} size={56} />
        <span className="absolute inset-0 flex items-center justify-center rounded-card bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
          {streak >= 2 ? (
            <Flame size={20} className="text-gold" fill="currentColor" />
          ) : (
            <Play size={20} className="text-text-primary" fill="currentColor" />
          )}
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-primary">
          {t('home.continueListening')}
          {streak >= 2 && <span className="ms-1.5 font-normal text-text-secondary">· {t('home.streak', { n: streak })}</span>}
        </p>
        <p className="mt-0.5 truncate font-naskh text-base text-text-primary">{surah.nameArabic}</p>
        <p className="truncate text-xs text-text-secondary">
          {surah.nameTransliteration} · {reciter.name}
        </p>
      </div>
    </button>
  )
}

/** Resolves PWA-shortcut query params (?continue=1&sleep=20) into real player actions. */
function useShortcutActions(reciters: Reciter[]) {
  const [params, setParams] = useSearchParams()

  useEffect(() => {
    if (reciters.length === 0) return
    const shouldContinue = params.get('continue') === '1'
    const sleepMinutes = Number(params.get('sleep'))

    if (shouldContinue) {
      const entry = getContinueListening()
      const surah = entry ? getSurah(entry.surahNumber) : null
      const reciter = entry ? findReciterById(reciters, entry.reciterId) : null
      if (entry && surah && reciter) {
        const moshaf = reciter.moshaf.find((m) => m.id === entry.moshafId)
        playSurahWithReciter(surah, reciter, moshaf, { startAt: entry.position })
      }
    }
    if (Number.isFinite(sleepMinutes) && sleepMinutes > 0) {
      usePlayerStore.getState().setSleepMinutes(sleepMinutes)
    }
    if (params.has('continue') || params.has('sleep')) setParams({}, { replace: true })
  }, [reciters, params, setParams])
}

export default function Home() {
  const { reciters, loading } = useReciters()
  const t = useT()
  const scrollScope = useScrollReveal<HTMLDivElement>()
  useShortcutActions(reciters)
  useSeo({
    path: '/',
    description:
      'Listen to the Holy Quran online: 150+ reciters, all 114 surahs, with synchronized Arabic text and translation. Free, no account, no ads.',
  })

  const featured = useMemo(
    () =>
      FEATURED_RECITERS.map((fr) => {
        const byId = fr.id > 0 ? reciters.find((r) => r.id === fr.id) : null
        const byName = byId ?? reciters.find((r) => r.name.toLowerCase().includes(fr.match))
        return { fr, reciter: byName ?? null }
      }),
    [reciters],
  )

  // Before the API resolves, show featured metadata; after, hide unresolved.
  const featuredVisible = reciters.length === 0 ? featured : featured.filter((f) => f.reciter)

  const popular = POPULAR_SURAH_NUMBERS.map(getSurah).filter(Boolean)

  return (
    <div ref={scrollScope} className="px-4 py-6 sm:px-8">
      <KahfFridayBanner />
      <HomeHero />

      {/* "At a glance" bento row — cell count is whatever the visitor actually has (0-3), never a forced empty tile. */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <ContinueListeningCard reciters={reciters} />
        <KhatamProgress />
        <PrayerTimesCard />
      </div>

      <div className="reveal">
        <FamousSection />
      </div>

      <Section title={t('home.featured')} seeAllTo="/reciters" className="reveal">
        <HScroll>
          {loading && reciters.length === 0
            ? Array.from({ length: 8 }).map((_, i) => <ReciterCardSkeleton key={i} />)
            : featuredVisible.map(({ fr, reciter }) => (
                <ReciterCard
                  key={fr.name}
                  name={fr.name}
                  arabicName={fr.arabicName}
                  flag={fr.flag}
                  country={fr.country}
                  reciter={reciter}
                />
              ))}
        </HScroll>
      </Section>

      <Section title={t('home.popular')} seeAllTo="/surahs" className="reveal">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {popular.map((s) => (
            <SurahCard key={s!.number} surah={s!} />
          ))}
        </div>
      </Section>

      <Section title={t('home.juzNavigator')} className="reveal">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => {
            const first = surahStartingJuz(juz)
            return (
              <Link
                key={juz}
                to={`/juz/${juz}`}
                className="group rounded-card bg-gradient-surah p-4 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <p className="font-naskh text-lg text-gold">{toArabicIndic(juz)}</p>
                <p className="mt-1 text-sm font-medium text-text-primary">{t('juz.title', { n: juz })}</p>
                <p className="truncate text-xs text-text-secondary">{first.nameTransliteration}</p>
              </Link>
            )
          })}
        </div>
      </Section>
    </div>
  )
}
