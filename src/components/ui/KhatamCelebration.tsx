import { AnimatePresence, motion } from 'framer-motion'
import { useKhatamStore } from '@/store/khatamStore'
import { useT } from '@/i18n'

/** Full-screen celebration shown once, the moment the 114th surah completes a khatam. */
export function KhatamCelebration() {
  const justCompleted = useKhatamStore((s) => s.justCompleted)
  const dismiss = useKhatamStore((s) => s.dismissCelebration)
  const t = useT()

  return (
    <AnimatePresence>
      {justCompleted && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-bg-base/90 px-6 backdrop-blur-xl"
          onClick={dismiss}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="w-[min(360px,92vw)] rounded-modal border border-border-default bg-bg-surface p-8 text-center shadow-card"
          >
            <p dir="rtl" className="font-naskh text-5xl leading-none text-gold">
              ختمة
            </p>
            <h2 className="mt-5 text-xl font-bold text-text-primary">{t('khatam.finishedTitle')}</h2>
            <p className="mt-2 text-sm text-text-secondary">{t('khatam.finishedBody')}</p>
            <button
              onClick={dismiss}
              className="mt-6 w-full rounded-pill bg-primary py-3 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
            >
              {t('onboarding.gotIt')}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
