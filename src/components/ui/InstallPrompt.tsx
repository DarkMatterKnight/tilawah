import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { usePlayerStore } from '@/store/playerStore'
import { cacheGet, cacheSet, TTL } from '@/lib/cache'
import { useT } from '@/i18n'

const DISMISS_KEY = 'pwa-install-dismissed'

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as { standalone?: boolean }).standalone === true
  )
}

/** One-tap "add to home screen" nudge — reuses the beforeinstallprompt the browser already fires. */
export function InstallPrompt() {
  const t = useT()
  const currentSurah = usePlayerStore((s) => s.currentSurah)
  const [event, setEvent] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(() => !!cacheGet<boolean>(DISMISS_KEY))

  useEffect(() => {
    if (isStandalone()) return
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => {
      setEvent(null)
      cacheSet(DISMISS_KEY, true)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const dismiss = () => {
    setDismissed(true)
    cacheSet(DISMISS_KEY, true, TTL.WEEK * 2) // reappear later if still not installed
  }

  const install = async () => {
    if (!event) return
    await event.prompt()
    setEvent(null)
  }

  const show = !!event && !dismissed && !currentSurah

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          className="fixed inset-x-2 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] z-40 flex items-center gap-3 rounded-2xl border border-border-default bg-bg-surface p-3.5 shadow-card lg:inset-x-auto lg:bottom-6 lg:end-6 lg:w-80"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Download size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">{t('pwa.installTitle')}</p>
            <p className="mt-0.5 text-xs text-text-secondary">{t('pwa.installBody')}</p>
            <div className="mt-2.5 flex items-center gap-4">
              <button onClick={install} className="text-sm font-semibold text-primary hover:text-primary-dim">
                {t('pwa.installCta')}
              </button>
              <button onClick={dismiss} className="text-sm text-text-muted hover:text-text-secondary">
                {t('pwa.installDismiss')}
              </button>
            </div>
          </div>
          <button
            onClick={dismiss}
            aria-label={t('pwa.installDismiss')}
            className="self-start text-text-muted hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
