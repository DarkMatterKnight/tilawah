import { useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Play, Shuffle, Heart, BadgeCheck, ChevronDown, AlertCircle, RefreshCw } from 'lucide-react'
import { useReciters } from '@/hooks/useReciters'
import { ReciterAvatar } from '@/components/quran/ReciterAvatar'
import { SurahRow } from '@/components/cards/SurahRow'
import { Skeleton } from '@/components/ui/Skeleton'
import { useFavoritesStore } from '@/store/favoritesStore'
import { playReciter, availableSurahs } from '@/lib/playback'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { colorPairFromSeed } from '@/lib/geometry'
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
  const t = useT()

  useSeo({
    path: `/reciter/${reciterId}`,
    title: reciter ? reciter.name : 'Reciter',
    description: reciter
      ? `Listen to the Holy Quran recited by ${reciter.name} — full surahs with synchronized text. Free on Sama.`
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
        <AlertCircle size={32} className="text-[#E07A5F]" />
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
      {/* banner */}
      <div
        className="relative px-4 pb-6 pt-10 sm:px-8"
        style={{ background: `linear-gradient(135deg, ${colors.from}, ${colors.to})` }}
      >
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
          <ReciterAvatar name={reciter.name} size={120} className="shadow-card" />
          <div className="text-center sm:text-left">
            <span className="flex items-center justify-center gap-1.5 text-xs font-medium text-primary sm:justify-start">
              <BadgeCheck size={15} /> {t('reciters.verified')}
            </span>
            <h1 className="mt-1 text-3xl font-bold text-text-primary sm:text-4xl">{reciter.name}</h1>
            <p className="mt-2 text-sm text-text-secondary">
              {t('common.surahs', { n: surahs.length })}
              {moshaf ? ` · ${moshaf.name}` : ''}
            </p>
          </div>
        </div>

        {/* actions */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            onClick={() => playReciter(reciter, { moshaf })}
            className="flex items-center gap-2 rounded-pill bg-primary px-6 py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
          >
            <Play size={18} fill="currentColor" /> {t('profile.playAll')}
          </button>
          <button
            onClick={() => playReciter(reciter, { shuffle: true })}
            className="flex items-center gap-2 rounded-pill border border-border-strong px-5 py-3 text-sm font-semibold text-text-primary transition-colors hover:border-primary hover:text-primary"
          >
            <Shuffle size={18} /> {t('profile.shuffle')}
          </button>
          <button
            onClick={() => toggleReciter(reciter.id)}
            aria-label={isFav ? 'Unfavorite reciter' : 'Favorite reciter'}
            className={cn(
              'flex h-12 w-12 items-center justify-center rounded-full border transition-colors',
              isFav ? 'border-primary text-primary' : 'border-border-strong text-text-secondary hover:text-text-primary',
            )}
          >
            <Heart size={20} fill={isFav ? 'currentColor' : 'none'} />
          </button>

          {reciter.moshaf.length > 1 && (
            <select
              value={moshaf?.id}
              onChange={(e) => setMoshafId(Number(e.target.value))}
              className="ml-auto h-11 rounded-pill border border-border-default bg-bg-surface/70 px-4 text-sm text-text-secondary focus:border-primary focus:outline-none"
              aria-label="Select narration"
            >
              {reciter.moshaf.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* surah list grouped by juz */}
      <div className="px-2 py-4 sm:px-6">
        {byJuz.map(([juz, list]) => {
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
                list.map((s, i) => <SurahRow key={s.number} surah={s} reciter={reciter} index={i} />)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
