import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, X, Play } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { useT } from '@/i18n'

const isFriday = () => new Date().getDay() === 5

function dismissKey(): string {
  const d = new Date()
  return `sama:kahf-dismissed:${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

/**
 * On Fridays, gently recommends Surah Al-Kahf (18) — a beloved Sunnah.
 * Dismissible for the day; reappears next Friday.
 */
export function KahfFridayBanner() {
  const t = useT()
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(dismissKey()) === '1'
    } catch {
      return false
    }
  })

  if (!isFriday() || dismissed) return null

  const dismiss = () => {
    try {
      localStorage.setItem(dismissKey(), '1')
    } catch {
      /* ignore */
    }
    setDismissed(true)
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-modal border border-gold-muted/40 bg-gradient-surah p-4 sm:p-5"
      >
        <Sparkles className="pointer-events-none absolute -right-3 -top-3 h-20 w-20 text-gold opacity-10" />
        <SurahArtwork surahNumber={18} size={56} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-text-primary">
            <span className="font-naskh text-gold">الكهف</span>
            {t('kahf.title')}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">{t('kahf.subtitle')}</p>
        </div>
        <Link
          to="/surah/18"
          className="flex shrink-0 items-center gap-2 rounded-pill bg-primary px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
        >
          <Play size={15} fill="currentColor" />
          <span className="hidden sm:inline">{t('kahf.cta')}</span>
        </Link>
        <button
          onClick={dismiss}
          aria-label="Dismiss"
          className="shrink-0 text-text-muted transition-colors hover:text-text-primary"
        >
          <X size={18} />
        </button>
      </motion.div>
    </AnimatePresence>
  )
}
