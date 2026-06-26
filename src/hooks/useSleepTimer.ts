import { useEffect, useState } from 'react'
import { usePlayerStore } from '@/store/playerStore'
import { toast } from '@/store/toastStore'

/**
 * Sleep-timer ownership: the *deadline* lives in the player store (survives
 * re-renders, readable by any component). The single ticking interval that
 * fires `pause()` lives in the engine hook, mounted exactly once near the app
 * root. The store action only sets/clears the deadline — it never owns a timer.
 */

/** Read-only countdown for display (no side effects). Safe to use anywhere. */
export function useSleepCountdown(): number | null {
  const sleepDeadline = usePlayerStore((s) => s.sleepDeadline)
  const [remaining, setRemaining] = useState<number | null>(null)

  useEffect(() => {
    if (sleepDeadline == null || sleepDeadline < 0) {
      setRemaining(null)
      return
    }
    const tick = () => setRemaining(Math.max(0, Math.ceil((sleepDeadline - Date.now()) / 1000)))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [sleepDeadline])

  return remaining
}

/** The authoritative timer engine — mount ONCE (in App). Pauses at the deadline. */
export function useSleepTimerEngine(): void {
  const sleepDeadline = usePlayerStore((s) => s.sleepDeadline)

  useEffect(() => {
    if (sleepDeadline == null || sleepDeadline < 0) return
    const id = window.setInterval(() => {
      const d = usePlayerStore.getState().sleepDeadline
      if (d == null || d < 0) return
      if (Date.now() >= d) {
        usePlayerStore.getState().clearSleep()
        usePlayerStore.getState().pause()
        toast.info('Sleep timer: playback paused')
      }
    }, 1000)
    return () => window.clearInterval(id)
  }, [sleepDeadline])
}
