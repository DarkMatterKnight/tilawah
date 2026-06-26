import { useState, useRef, useEffect } from 'react'
import { Moon } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePlayerStore } from '@/store/playerStore'
import { useSleepCountdown } from '@/hooks/useSleepTimer'
import { formatTime } from '@/lib/arabic'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

const OPTIONS = [15, 30, 60] as const

/** Sleep-timer dropdown. Remaining time comes from useSleepTimer (Western nums). */
export function SleepTimerMenu({ size = 18 }: { size?: number }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const remaining = useSleepCountdown()
  const sleepDeadline = usePlayerStore((s) => s.sleepDeadline)
  const setSleepMinutes = usePlayerStore((s) => s.setSleepMinutes)
  const setSleepEndOfSurah = usePlayerStore((s) => s.setSleepEndOfSurah)
  const clearSleep = usePlayerStore((s) => s.clearSleep)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    window.addEventListener('mousedown', onClick)
    return () => window.removeEventListener('mousedown', onClick)
  }, [open])

  const active = sleepDeadline != null

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Sleep timer"
        className={cn('flex items-center gap-1 transition-colors', active ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}
      >
        <Moon size={size} />
        {remaining != null && (
          <span className="text-[11px] tabular-nums">{formatTime(remaining)}</span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full right-0 z-50 mb-2 w-44 overflow-hidden rounded-card border border-border-default bg-bg-overlay/95 p-1 shadow-card backdrop-blur-xl"
          >
            <p className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-text-muted">
              {t('sleep.title')}
            </p>
            {OPTIONS.map((m) => (
              <button
                key={m}
                onClick={() => {
                  setSleepMinutes(m)
                  setOpen(false)
                }}
                className="block w-full rounded-md px-3 py-2 text-start text-sm text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
              >
                {t('sleep.minutes', { n: m })}
              </button>
            ))}
            <button
              onClick={() => {
                setSleepEndOfSurah()
                setOpen(false)
              }}
              className="block w-full rounded-md px-3 py-2 text-start text-sm text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
            >
              {t('sleep.endOfSurah')}
            </button>
            {active && (
              <button
                onClick={() => {
                  clearSleep()
                  setOpen(false)
                }}
                className="mt-1 block w-full rounded-md px-3 py-2 text-start text-sm text-[#E07A5F] transition-colors hover:bg-bg-elevated"
              >
                {t('sleep.turnOff')}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
