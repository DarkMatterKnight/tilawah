import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search as SearchIcon } from 'lucide-react'
import { useReciters } from '@/hooks/useReciters'
import { SURAHS } from '@/data/surahs'
import { SurahCard } from '@/components/cards/SurahCard'
import { ReciterCard } from '@/components/cards/ReciterCard'
import { Section } from '@/components/ui/Section'
import { useT } from '@/i18n'

function useDebounced<T>(value: T, delay = 300): T {
  const [v, setV] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setV(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return v
}

export default function Search() {
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState(params.get('q') ?? '')
  const debounced = useDebounced(query, 300)
  const { reciters } = useReciters()
  const t = useT()

  useEffect(() => {
    setParams(debounced ? { q: debounced } : {}, { replace: true })
  }, [debounced, setParams])

  const q = debounced.trim().toLowerCase()

  const surahResults = useMemo(() => {
    if (!q) return []
    return SURAHS.filter(
      (s) =>
        s.nameTransliteration.toLowerCase().includes(q) ||
        s.nameEnglish.toLowerCase().includes(q) ||
        s.nameArabic.includes(debounced.trim()) ||
        String(s.number) === q,
    )
  }, [q, debounced])

  const reciterResults = useMemo(() => {
    if (!q) return []
    return reciters.filter((r) => r.name.toLowerCase().includes(q))
  }, [q, reciters])

  return (
    <div className="px-4 py-6 sm:px-8">
      <h1 className="text-2xl font-bold text-text-primary">{t('search.title')}</h1>

      <div className="mt-4 flex items-center gap-3 rounded-pill border border-border-default bg-bg-surface px-4">
        <SearchIcon size={18} className="text-text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('search.placeholder')}
          className="h-12 flex-1 bg-transparent text-base text-text-primary placeholder:text-text-muted focus:outline-none"
          aria-label={t('search.title')}
        />
      </div>

      {!q && (
        <p className="mt-12 text-center text-sm text-text-muted">
          {t('search.hint', { n: reciters.length || '150+' })}
        </p>
      )}

      {q && surahResults.length === 0 && reciterResults.length === 0 && (
        <p className="mt-12 text-center text-sm text-text-muted">{t('search.noResults', { q: debounced.trim() })}</p>
      )}

      {reciterResults.length > 0 && (
        <Section title={`${t('search.reciters')} · ${reciterResults.length}`}>
          <div className="grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {reciterResults.slice(0, 18).map((r) => (
              <ReciterCard key={r.id} name={r.name} reciter={r} />
            ))}
          </div>
        </Section>
      )}

      {surahResults.length > 0 && (
        <Section title={`${t('search.surahs')} · ${surahResults.length}`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {surahResults.map((s) => (
              <SurahCard key={s.number} surah={s} />
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}
