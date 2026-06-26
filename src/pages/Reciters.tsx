import { useMemo, useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { useReciters } from '@/hooks/useReciters'
import { ReciterCard } from '@/components/cards/ReciterCard'
import { ReciterCardSkeleton } from '@/components/ui/Skeleton'
import { cn } from '@/lib/cn'

export default function Reciters() {
  const { reciters, loading, error, retry } = useReciters()
  const [query, setQuery] = useState('')
  const [rewaya, setRewaya] = useState('all')

  const rewayat = useMemo(() => {
    const set = new Set<string>()
    reciters.forEach((r) => r.moshaf.forEach((m) => set.add(m.name)))
    return ['all', ...Array.from(set).sort()]
  }, [reciters])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return reciters.filter((r) => {
      const matchesQ = !q || r.name.toLowerCase().includes(q)
      const matchesRewaya = rewaya === 'all' || r.moshaf.some((m) => m.name === rewaya)
      return matchesQ && matchesRewaya
    })
  }, [reciters, query, rewaya])

  return (
    <div className="px-4 py-6 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Reciters</h1>
          <p className="mt-1 text-sm text-text-secondary">
            {loading ? 'Loading reciters…' : `${reciters.length} reciters available`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reciters…"
            className="h-10 w-48 rounded-pill border border-border-default bg-bg-surface px-4 text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
            aria-label="Search reciters"
          />
          <select
            value={rewaya}
            onChange={(e) => setRewaya(e.target.value)}
            className="h-10 max-w-[200px] rounded-pill border border-border-default bg-bg-surface px-4 text-sm text-text-secondary focus:border-primary focus:outline-none"
            aria-label="Filter by narration"
          >
            {rewayat.map((r) => (
              <option key={r} value={r}>
                {r === 'all' ? 'All narrations' : r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-10 flex flex-col items-center justify-center gap-3 rounded-modal border border-border-subtle bg-bg-surface py-16 text-center">
          <AlertCircle size={32} className="text-[#E07A5F]" />
          <p className="text-sm text-text-secondary">Couldn't load the reciter list.</p>
          <button
            onClick={retry}
            className="flex items-center gap-2 rounded-pill bg-primary px-5 py-2.5 text-sm font-semibold text-bg-base transition-colors hover:bg-primary-dim"
          >
            <RefreshCw size={16} /> Try again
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
        <p className="mt-12 text-center text-sm text-text-muted">No reciters match your filters.</p>
      )}
    </div>
  )
}
