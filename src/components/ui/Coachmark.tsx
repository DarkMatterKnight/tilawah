import { AnimatePresence, motion } from 'framer-motion'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

interface CoachmarkProps {
  show: boolean
  message: string
  onDismiss: () => void
  onSkip: () => void
  className?: string
}

/** Small anchored tip bubble — inverted theme tokens so it auto-contrasts in light/dark. */
export function Coachmark({ show, message, onDismiss, onSkip, className }: CoachmarkProps) {
  const t = useT()
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => e.stopPropagation()}
          className={cn('z-50 w-56 rounded-xl bg-text-primary p-3 text-bg-base shadow-card', className)}
        >
          <p className="text-xs leading-relaxed">{message}</p>
          <div className="mt-2 flex items-center justify-between">
            <button onClick={onSkip} className="text-[11px] font-medium text-bg-base/60 hover:text-bg-base">
              {t('onboarding.skip')}
            </button>
            <button onClick={onDismiss} className="text-[11px] font-semibold text-bg-base">
              {t('onboarding.gotIt')}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
