import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Play } from 'lucide-react'
import type { Surah, Reciter } from '@/types'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { RevelationBadge } from '@/components/ui/RevelationBadge'
import { toArabicIndic } from '@/lib/arabic'
import { playSurahWithReciter } from '@/lib/playback'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

interface SurahCardProps {
  surah: Surah
  /** Optional reciter context for instant play; otherwise navigates. */
  reciter?: Reciter | null
  className?: string
}

export function SurahCard({ surah, reciter, className }: SurahCardProps) {
  const t = useT()
  const handlePlay = (e: React.MouseEvent) => {
    if (!reciter) return // let the Link navigate to the surah page
    e.preventDefault()
    e.stopPropagation()
    playSurahWithReciter(surah, reciter)
  }

  return (
    <Link to={`/surah/${surah.number}`} className="block">
      <motion.div
        whileHover={{ scale: 1.02 }}
        transition={{ duration: 0.15, ease: 'easeOut' }}
        className={cn(
          'group flex items-center gap-3 rounded-card bg-gradient-card p-3 shadow-card transition-shadow hover:shadow-card-hover',
          className,
        )}
      >
        <div className="relative shrink-0">
          <SurahArtwork surahNumber={surah.number} size={52} />
          <button
            onClick={handlePlay}
            aria-label={`Play ${surah.nameTransliteration}`}
            className="absolute inset-0 flex items-center justify-center rounded-card bg-black/55 opacity-0 transition-opacity group-hover:opacity-100"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-accent shadow-glow-green">
              <Play size={16} className="ml-0.5" fill="currentColor" />
            </span>
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-naskh text-sm text-gold">{toArabicIndic(surah.number)}</span>
            <p dir="rtl" className="truncate font-naskh text-base text-text-primary">
              {surah.nameArabic}
            </p>
          </div>
          <p className="mt-0.5 truncate text-xs text-text-secondary">
            {surah.nameTransliteration} · {t('common.verses', { n: surah.ayahCount })}
          </p>
        </div>

        <RevelationBadge type={surah.revelationType} className="hidden sm:flex" />
      </motion.div>
    </Link>
  )
}
