import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { useT } from '@/i18n'

/** Slim banner shown when the browser goes offline. */
export function OfflineBanner() {
  const t = useT()
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    const on = () => setOffline(false)
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  return (
    <AnimatePresence>
      {offline && (
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          className="fixed inset-x-0 top-0 z-[70] flex items-center justify-center gap-2 bg-gold py-1.5 text-xs font-medium text-on-accent backdrop-blur"
        >
          <WifiOff size={14} />
          {t('offline.message')}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
