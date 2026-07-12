import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Play, Shuffle, Heart, ChevronDown, AlertCircle, RefreshCw } from 'lucide-react'
import { useReciters } from '@/hooks/useReciters'
import { ReciterAvatar } from '@/components/quran/ReciterAvatar'
import { SurahRow } from '@/components/cards/SurahRow'
import { Skeleton } from '@/components/ui/Skeleton'
import { Coachmark } from '@/components/ui/Coachmark'
import { useSettingsStore } from '@/store/settingsStore'
import { reciterDisplayName, moshafDisplayName } from '@/lib/displayName'
import { useFavoritesStore } from '@/store/favoritesStore'
import { playReciter, availableSurahs } from '@/lib/playback'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { colorPairFromSeed } from '@/lib/geometry'
import { useCoachTip } from '@/hooks/useCoachTip'
import { useT } from '@/i18n'
import { useSeo } from '@/lib/seo'
import { cn } from '@/lib/cn'
import type { Surah } from '@/types'

export default function ReciterProfile() {
  const { id } = useParams()
  const reciterId = Number(id)
  const { reciters, loading, error, retry } = useReciters()
  const reciter = reciters.find((r) => r.id === reciterId) ?? null

  const [moshafId, setMoshafId] = useState<number | null>(null)
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set())

  const isFav = useFavoritesStore((s) => s.reciterIds.includes(reciterId))
  const toggleReciter = useFavoritesStore((s) => s.toggleReciter)
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  const narrationTip = useCoachTip('narration')

  useSeo({
    path: `/reciter/${reciterId}`,
    title: reciter ? reciter.name : 'Reciter',
    description: reciter
      ? `Listen to the Holy Quran recited by ${reciter.name}: full surahs with synchronized text. Free on Tilawah.`
      : undefined,
    jsonLd: reciter
      ? {
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          mainEntity: {
            '@type': 'Person',
            name: reciter.name,
            alternateName: reciter.arabicName || undefined,
            jobTitle: 'Quran Reciter',
          },
        }
      : undefined,
  })

  const moshaf = useMemo(() => {
    if (!reciter) return undefined
    return reciter.moshaf.find((m) => m.id === moshafId) ?? defaultMoshaf(reciter)
  }, [reciter, moshafId])

  const surahs = useMemo(
    () => (reciter ? availableSurahs(reciter, moshaf) : []),
    [reciter, moshaf],
  )

  const byJuz = useMemo(() => {
    const groups = new Map<number, Surah[]>()
    surahs.forEach((s) => {
      const arr = groups.get(s.juzStart) ?? []
      arr.push(s)
      groups.set(s.juzStart, arr)
    })
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0])
  }, [surahs])

  if (loading && reciters.length === 0) {
    return (
      <div className="px-4 py-6 sm:px-8">
        <Skeleton className="h-48 w-full rounded-modal" />
        <div className="mt-6 space-y-2">
          {Array.from({ length: 10 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <AlertCircle size={32} className="text-danger" />
        <p className="text-sm text-text-secondary">{t('profile.loadError')}</p>
        <button onClick={retry} className="flex items-center gap-2 rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-on-accent">
          <RefreshCw size={16} /> {t('common.tryAgain')}
        </button>
      </div>
    )
  }

  if (!reciter) {
    return <p className="px-8 py-24 text-center text-text-muted">{t('profile.notFound')}</p>
  }

  const colors = colorPairFromSeed(reciter.name)

  return (
    <div>
      {/* banner — the seeded gradient is always dark, so content is light-on-dark
          in every theme (a deliberate, consistent hero like an artist page) */}
      <div
        className="relative px-4 pb-6 pt-10 text-white sm:px-8"
        style={{ background: `linear-gradient(135deg, ${colors.from}, ${colors.to})` }}
      >
        {/* legibility scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />

        <div className="relative flex flex-col items-center gap-5 sm:flex-row sm:items-end">
          <ReciterAvatar name={reciter.name} size={120} className="shadow-card" />
          <div className="text-center sm:text-start">
            <h1 dir="auto" className="text-3xl font-bold sm:text-4xl">
              {reciterDisplayName(reciter, lang)}
            </h1>
            <p className="mt-2 text-sm text-white/70">
              {t('common.surahs', { n: surahs.length })}
              {moshaf ? ` · ${moshafDisplayName(moshaf, lang)}` : ''}
            </p>
          </div>
        </div>

        {/* actions */}
        <div className="relative mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={() => playReciter(reciter, { moshaf })}
            className="flex items-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-on-accent shadow-glow-green transition-colors hover:bg-primary-dim"
          >
            <Play size={18} fill="currentColor" /> {t('profile.playAll')}
          </button>
          <button
            onClick={() => playReciter(reciter, { shuffle: true })}
            className="flex items-center gap-2 rounded-pill border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white/10"
          >
            <Shuffle size={18} /> {t('profile.shuffle')}
          </button>
          <button
            onClick={() => toggleReciter(reciter.id)}
            aria-label={isFav ? 'Unfavorite reciter' : 'Favorite reciter'}
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-full border transition-colors',
              isFav ? 'border-white bg-white/15 text-white' : 'border-white/40 text-white/80 hover:bg-white/10',
            )}
          >
            <Heart size={20} fill={isFav ? 'currentColor' : 'none'} />
          </button>

          {reciter.moshaf.length > 1 && (
            <div className="relative ms-auto">
              <select
                value={moshaf?.id}
                onChange={(e) => setMoshafId(Number(e.target.value))}
                className="h-11 rounded-pill border border-white/25 bg-black/30 px-4 text-sm text-white focus:border-white focus:outline-none"
                aria-label="Select narration"
              >
                {reciter.moshaf.map((m) => (
                  <option key={m.id} value={m.id} className="text-text-primary">
                    {moshafDisplayName(m, lang)}
                  </option>
                ))}
              </select>
              <Coachmark
                show={narrationTip.show}
                message={t('onboarding.narrationTip')}
                onDismiss={narrationTip.gotIt}
                onSkip={narrationTip.skip}
                className="absolute end-0 top-full mt-2"
              />
            </div>
          )}
        </div>
      </div>

      {/* surah list grouped by juz */}
      <div className="px-2 py-4 sm:px-6">
        {byJuz.map(([juz, list], juzIdx) => {
          const isCollapsed = collapsed.has(juz)
          return (
            <div key={juz} className="mb-2">
              <button
                onClick={() =>
                  setCollapsed((prev) => {
                    const n = new Set(prev)
                    n.has(juz) ? n.delete(juz) : n.add(juz)
                    return n
                  })
                }
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-text-muted transition-colors hover:text-text-secondary"
              >
                <ChevronDown size={14} className={cn('transition-transform', isCollapsed && '-rotate-90')} />
                {t('juz.title', { n: juz })}
                <span className="text-text-muted/60">· {list.length}</span>
              </button>
              {!isCollapsed &&
                list.map((s, i) => (
                  <SurahRow
                    key={s.number}
                    surah={s}
                    reciter={reciter}
                    index={i}
                    moshaf={moshaf}
                    showDownloadTip={juzIdx === 0 && i === 0 && !narrationTip.show}
                  />
                ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}
