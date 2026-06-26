import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useFavoritesStore } from '@/store/favoritesStore'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getSurah } from '@/data/surahs'
import { ReciterCard } from '@/components/cards/ReciterCard'
import { SurahCard } from '@/components/cards/SurahCard'
import { Section } from '@/components/ui/Section'
import { useT } from '@/i18n'

export default function Favorites() {
  const reciterIds = useFavoritesStore((s) => s.reciterIds)
  const surahNumbers = useFavoritesStore((s) => s.surahNumbers)
  const { reciters } = useReciters()
  const t = useT()

  const favReciters = reciterIds
    .map((id) => findReciterById(reciters, id))
    .filter((r): r is NonNullable<typeof r> => !!r)
  const favSurahs = surahNumbers.map(getSurah).filter((s): s is NonNullable<typeof s> => !!s)

  const empty = reciterIds.length === 0 && surahNumbers.length === 0

  return (
    <div className="px-4 py-6 sm:px-8">
      <h1 className="text-2xl font-bold text-text-primary">{t('fav.title')}</h1>

      {empty && (
        <div className="mt-12 flex flex-col items-center justify-center gap-3 rounded-modal border border-border-subtle bg-bg-surface py-20 text-center">
          <Heart size={32} className="text-text-muted" />
          <p className="text-sm text-text-secondary">{t('fav.empty')}</p>
          <Link to="/reciters" className="text-sm font-medium text-primary hover:text-primary-dim">
            {t('fav.browse')}
          </Link>
        </div>
      )}

      {favReciters.length > 0 && (
        <Section title={t('fav.reciters')}>
          <div className="grid grid-cols-2 justify-items-center gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {favReciters.map((r) => (
              <ReciterCard key={r.id} name={r.name} reciter={r} />
            ))}
          </div>
        </Section>
      )}

      {favSurahs.length > 0 && (
        <Section title={t('fav.surahs')}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {favSurahs.map((s) => (
              <SurahCard key={s.number} surah={s} />
            ))}
          </div>
        </Section>
      )}
    </div>
  )
}
