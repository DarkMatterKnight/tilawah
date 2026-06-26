import { useMemo, useState } from 'react'
import { SURAHS } from '@/data/surahs'
import { SurahCard } from '@/components/cards/SurahCard'
import { useT } from '@/i18n'
import { useSeo } from '@/lib/seo'
import { cn } from '@/lib/cn'

type Filter = 'all' | 'Meccan' | 'Medinan'

export default function Surahs() {
  const t = useT()
  useSeo({
    path: '/surahs',
    title: 'All Surahs',
    description: 'All 114 surahs of the Holy Quran — listen, read along, and download recitations.',
  })
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SURAHS.filter((s) => {
      const matchesQ =
        !q ||
        s.nameTransliteration.toLowerCase().includes(q) ||
        s.nameEnglish.toLowerCase().includes(q) ||
        s.nameArabic.includes(query.trim()) ||
        String(s.number) === q
      const matchesType = filter === 'all' || s.revelationType === filter
      return matchesQ && matchesType
    })
  }, [query, filter])

  return (
    <div className="px-4 py-6 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{t('surahs.title')}</h1>
          <p className="mt-1 text-sm text-text-secondary">{t('surahs.subtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('surahs.search')}
            className="h-10 w-48 rounded-pill border border-border-default bg-bg-surface px-4 text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none"
            aria-label={t('surahs.search')}
          />
          <div className="flex gap-1 rounded-pill border border-border-subtle bg-bg-surface p-1">
            {(['all', 'Meccan', 'Medinan'] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'rounded-pill px-3 py-1.5 text-xs font-medium transition-colors',
                  filter === f ? 'bg-primary text-on-accent' : 'text-text-secondary hover:text-text-primary',
                )}
              >
                {f === 'all' ? t('surahs.all') : f === 'Meccan' ? t('revelation.meccan') : t('revelation.medinan')}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((s) => (
          <SurahCard key={s.number} surah={s} />
        ))}
      </div>

      {list.length === 0 && (
        <p className="mt-12 text-center text-sm text-text-muted">{t('surahs.noMatch')}</p>
      )}
    </div>
  )
}
