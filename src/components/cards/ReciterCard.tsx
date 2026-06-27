import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Play, Loader2 } from 'lucide-react'
import type { Reciter } from '@/types'
import { ReciterAvatar } from '@/components/quran/ReciterAvatar'
import { playReciter } from '@/lib/playback'
import { useSettingsStore } from '@/store/settingsStore'
import { cn } from '@/lib/cn'

interface ReciterCardProps {
  name: string
  arabicName?: string
  flag?: string
  country?: string
  /** Resolved reciter (enables play + navigation); null while still loading. */
  reciter?: Reciter | null
  className?: string
}

/** 180×220 reciter card with hover play overlay and geometric avatar. */
export function ReciterCard({ name, arabicName, flag, country, reciter, className }: ReciterCardProps) {
  const resolved = !!reciter
  const lang = useSettingsStore((s) => s.language)
  const ar = arabicName ?? reciter?.arabicName
  const en = reciter?.name ?? name
  const primaryArabic = lang === 'ar' && !!ar
  const primaryName = primaryArabic ? ar! : en

  const handlePlay = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (reciter) playReciter(reciter)
  }

  const inner = (
    <motion.div
      whileHover={{ scale: resolved ? 1.02 : 1 }}
      transition={{ duration: 0.15, ease: 'easeOut' }}
      className={cn(
        'group relative flex h-[220px] w-[180px] shrink-0 flex-col items-center rounded-card bg-gradient-card p-4 shadow-card transition-shadow',
        resolved && 'hover:shadow-card-hover',
        !resolved && 'opacity-70',
        className,
      )}
    >
      <div className="relative">
        <ReciterAvatar name={reciter?.name ?? name} size={104} showInitials />
        <button
          onClick={handlePlay}
          disabled={!resolved}
          aria-label={`Play ${name}`}
          className={cn(
            'absolute -bottom-1 -right-1 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-on-accent shadow-glow-green transition-all',
            resolved
              ? 'translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100'
              : 'cursor-default',
          )}
        >
          {resolved ? <Play size={18} className="ml-0.5" fill="currentColor" /> : <Loader2 size={16} className="animate-spin" />}
        </button>
      </div>

      <div className="mt-4 w-full text-center">
        <p
          className={cn('truncate text-base text-text-primary', primaryArabic && 'font-naskh')}
          dir={primaryArabic ? 'rtl' : 'auto'}
        >
          {primaryName}
        </p>
        <p className="mt-1 truncate text-xs text-text-secondary">
          {flag && <span className="me-1">{flag}</span>}
          {country ?? (primaryArabic ? en : (ar ?? en))}
        </p>
      </div>
    </motion.div>
  )

  if (resolved) {
    return (
      <Link to={`/reciter/${reciter!.id}`} className="block">
        {inner}
      </Link>
    )
  }
  return inner
}
