import { useMemo, useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { useReciters } from '@/hooks/useReciters'
import { ReciterCard } from '@/components/cards/ReciterCard'
import { ReciterCardSkeleton } from '@/components/ui/Skeleton'
import { useSettingsStore } from '@/store/settingsStore'
import { moshafDisplayName } from '@/lib/displayName'
import { useT } from '@/i18n'
import { useSeo } from '@/lib/seo'
import { cn } from '@/lib/cn'

export default function Reciters() {
  const { reciters, loading, error, retry } = useReciters()
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  useSeo({
    path: '/reciters',
    title: 'Browse Reciters',
    description: 'Browse 150+ Quran reciters and listen to every surah: Sudais, Alafasy, Minshawi, Husary, Abdul Basit and more.',
  })
  const [query, setQuery] = useState('')
  const [rewaya, setRewaya] = useState('all')

  // Keyed by the (stable, language-independent) English name; label localizes.
  const rewayat = useMemo(() => {
    const byName = new Map<string, string | undefined>()
    reciters.forEach((r) => r.moshaf.forEach((m) => byName.set(m.name, m.arabicName)))
    return [
      { value: 'all', label: t('reciters.allNarrations') },
      ...Array.from(byName.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, arabicName]) => ({ value: name, label: moshafDisplayName({ name, arabicName }, lang) })),
    ]
  }, [reciters, lang, t])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reciters.filter((r) => {
      const matchesQ =
        !q || r.name.toLowerCase().includes(q) || (r.arabicName ? r.arabicName.includes(query.trim()) : false)
      const matchesRewaya = rewaya === 'all' || r.moshaf.some((m) => m.name === rewaya)
      return matchesQ && matchesRewaya
    })
  }, [reciters, query, rewaya])

  return (
    <div className="px-4 py-6 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{t('reciters.title')}</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {loading ? t('reciters.loading') : t('reciters.count', { n: reciters.length })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            dir="auto"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('reciters.search')}
            className="h-10 w-48 rounded-pill border border-border-default bg-bg-surface px-4 text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
            aria-label={t('reciters.search')}
          />
          <select
            value={rewaya}
            onChange={(e) => setRewaya(e.target.value)}
            className="h-10 max-w-[200px] rounded-pill border border-border-default bg-bg-surface px-4 text-sm text-text-secondary focus:border-primary focus:outline-none"
            aria-label="Filter by narration"
          >
            {rewayat.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-10 flex flex-col items-center justify-center gap-3 rounded-modal border border-border-subtle bg-bg-surface py-16 text-center">
          <AlertCircle size={32} className="text-danger" />
          <p className="text-sm text-text-secondary">{t('reciters.loadError')}</p>
          <button
            onClick={retry}
            className="flex items-center gap-2 rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
          >
            <RefreshCw size={16} /> {t('common.tryAgain')}
          </button>
        </div>
      )}

      <div
        className={cn(
          'mt-6 grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6',
        )}
      >
        {loading && reciters.length === 0
          ? Array.from({ length: 18 }).map((_, i) => <ReciterCardSkeleton key={i} />)
          : filtered.map((r) => <ReciterCard key={r.id} name={r.name} reciter={r} />)}
      </div>

      {!loading && !error && filtered.length === 0 && (
        <p className="mt-12 text-center text-sm text-text-muted">{t('reciters.noMatch')}</p>
      )}
    </div>
  )
}
