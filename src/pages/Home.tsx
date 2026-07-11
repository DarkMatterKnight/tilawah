import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Mic2, Shuffle, Play, Flame } from 'lucide-react'
import { POPULAR_SURAH_NUMBERS, getSurah, surahStartingJuz } from '@/data/surahs'
import { FEATURED_RECITERS } from '@/data/featuredReciters'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getContinueListening, getRecentlyPlayed, usePlayerStore } from '@/store/playerStore'
import { playSurahWithReciter } from '@/lib/playback'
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
  const randomSurah = () => navigate(`/surah/${1 + Math.floor(Math.random() * 114)}`)

  return (
    <div className="relative overflow-hidden rounded-modal bg-gradient-hero px-6 py-12 sm:px-10 sm:py-16">
      <ArabescCorner className="absolute -right-6 -top-6 h-44 w-44 opacity-[0.08]" />
      <div className="relative max-w-2xl">
        <h1 dir="rtl" className="animate-fade-in-up font-naskh text-4xl leading-tight text-text-primary sm:text-5xl">
          اسمع القرآن الكريم
        </h1>
        <p className="mt-4 max-w-lg text-sm text-text-secondary sm:text-base">
          {t('home.heroSubtitle')}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            to="/reciters"
            className="flex items-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
          >
            <Mic2 size={18} /> {t('home.browseReciters')}
          </Link>
          <button
            onClick={randomSurah}
            className="flex items-center gap-2 rounded-pill border border-border-strong px-6 py-3 text-sm font-semibold text-text-primary transition-colors hover:border-primary hover:text-primary"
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

function ContinueListening({ reciters }: { reciters: Reciter[] }) {
  const t = useT()
  const entry = useMemo(() => getContinueListening(), [])
  const streak = useMemo(() => computeStreak(getRecentlyPlayed()), [])
  if (!entry) return null
  const surah = getSurah(entry.surahNumber)
  const reciter = findReciterById(reciters, entry.reciterId)
  if (!surah || !reciter) return null
  const moshaf = reciter.moshaf.find((m) => m.id === entry.moshafId)

  const title =
    streak >= 2 ? `${t('home.continueListening')} · ${t('home.streak', { n: streak })}` : t('home.continueListening')

  return (
    <Section title={title} dot>
      <button
        onClick={() => playSurahWithReciter(surah, reciter, moshaf, { startAt: entry.position })}
        className="group flex w-full max-w-md items-center gap-4 rounded-card bg-gradient-card p-3 text-left shadow-card transition-shadow hover:shadow-card-hover"
      >
        <div className="relative">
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
          <p className="truncate font-naskh text-base text-text-primary">{surah.nameArabic}</p>
          <p className="truncate text-xs text-text-secondary">
            {surah.nameTransliteration} · {reciter.name}
          </p>
        </div>
      </button>
    </Section>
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
  useShortcutActions(reciters)
  useSeo({
    path: '/',
    description:
      'Listen to the Holy Quran online — 150+ reciters, all 114 surahs, with synchronized Arabic text and translation. Free, no account, no ads.',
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
    <div className="px-4 py-6 sm:px-8">
      <KahfFridayBanner />
      <HomeHero />

      <ContinueListening reciters={reciters} />
      <KhatamProgress />
      <PrayerTimesCard />

      <FamousSection />

      <Section title={t('home.featured')} seeAllTo="/reciters">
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

      <Section title={t('home.popular')} seeAllTo="/surahs">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {popular.map((s) => (
            <SurahCard key={s!.number} surah={s!} />
          ))}
        </div>
      </Section>

      <Section title={t('home.juzNavigator')}>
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
