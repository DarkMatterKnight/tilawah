import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react'
import { useToastStore } from '@/store/toastStore'
import type { ToastVariant } from '@/types'

const ICON = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
} as const

const ACCENT: Record<ToastVariant, string> = {
  info: 'text-text-secondary',
  success: 'text-primary',
  error: 'text-[#E07A5F]',
}

/** Bottom-right toast host. Slide-in, auto-dismiss handled by the store. */
export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts)
  const dismiss = useToastStore((s) => s.dismiss)

  return (
    <div className="pointer-events-none fixed right-4 z-[60] flex w-[min(360px,90vw)] flex-col gap-2 bottom-[calc(9rem+env(safe-area-inset-bottom))] lg:bottom-28">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = ICON[t.variant]
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, x: 40, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto flex items-start gap-3 rounded-card border border-border-default bg-bg-overlay/95 px-4 py-3 shadow-card backdrop-blur-xl"
            >
              <Icon size={18} className={`mt-0.5 shrink-0 ${ACCENT[t.variant]}`} />
              <p className="flex-1 text-sm text-text-primary">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="shrink-0 text-text-muted transition-colors hover:text-text-primary"
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
