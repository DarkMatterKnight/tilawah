import { useParams, Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { surahsInJuz } from '@/data/surahs'
import { SurahCard } from '@/components/cards/SurahCard'
import { toArabicIndic } from '@/lib/arabic'
import { useT } from '@/i18n'

export default function JuzPage() {
  const { number } = useParams()
  const juz = Math.min(30, Math.max(1, Number(number) || 1))
  const list = surahsInJuz(juz)
  const t = useT()

  return (
    <div className="px-4 py-6 sm:px-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-card bg-gradient-surah font-naskh text-2xl text-gold">
            {toArabicIndic(juz)}
          </span>
          <div>
            <h1 className="text-2xl font-bold text-text-primary">{t('juz.title', { n: juz })}</h1>
            <p className="mt-1 text-sm text-text-secondary">{t('juz.count', { n: list.length })}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {juz > 1 && (
            <Link
              to={`/juz/${juz - 1}`}
              aria-label="Previous juz"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border-default text-text-secondary transition-colors hover:text-text-primary"
            >
              <ChevronLeft size={18} />
            </Link>
          )}
          {juz < 30 && (
            <Link
              to={`/juz/${juz + 1}`}
              aria-label="Next juz"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-border-default text-text-secondary transition-colors hover:text-text-primary"
            >
              <ChevronRight size={18} />
            </Link>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((s) => (
          <SurahCard key={s.number} surah={s} />
        ))}
      </div>
    </div>
  )
}
