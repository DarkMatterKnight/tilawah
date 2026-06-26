import type { PlaybackRate } from '@/types'
import { usePlayerStore } from '@/store/playerStore'
import { cn } from '@/lib/cn'

const RATES: PlaybackRate[] = [0.75, 1, 1.25, 1.5]

/** Cycles playback speed through 0.75× → 1× → 1.25× → 1.5×. */
export function PlaybackRateButton({ className }: { className?: string }) {
  const rate = usePlayerStore((s) => s.playbackRate)
  const setRate = usePlayerStore((s) => s.setPlaybackRate)

  const cycle = () => {
    const i = RATES.indexOf(rate)
    setRate(RATES[(i + 1) % RATES.length])
  }

  return (
    <button
      onClick={cycle}
      aria-label={`Playback speed ${rate}×`}
      className={cn(
        'min-w-[34px] rounded-pill border border-border-default px-2 py-1 text-xs font-semibold tabular-nums transition-colors',
        rate !== 1 ? 'border-primary/40 text-primary' : 'text-text-secondary hover:text-text-primary',
        className,
      )}
    >
      {rate}×
    </button>
  )
}
