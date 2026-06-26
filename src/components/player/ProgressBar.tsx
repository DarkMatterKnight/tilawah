import { useRef, useState } from 'react'
import { usePlayerStore } from '@/store/playerStore'
import { cn } from '@/lib/cn'

interface ProgressBarProps {
  /** thin = 3px persistent player bar; thick = page/fullscreen seek bar */
  variant?: 'thin' | 'thick'
  className?: string
}

/** Custom seek bar showing played + buffered ranges; click/drag to seek. */
export function ProgressBar({ variant = 'thin', className }: ProgressBarProps) {
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const buffered = usePlayerStore((s) => s.buffered)
  const seek = usePlayerStore((s) => s.seek)
  const barRef = useRef<HTMLDivElement>(null)
  const [hovering, setHovering] = useState(false)

  const pct = duration > 0 ? (currentTime / duration) * 100 : 0
  const bufPct = duration > 0 ? Math.min(100, (buffered / duration) * 100) : 0

  const seekToClientX = (clientX: number) => {
    const el = barRef.current
    if (!el || duration <= 0) return
    const rect = el.getBoundingClientRect()
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    seek(ratio * duration)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    seekToClientX(e.clientX)
    const move = (ev: PointerEvent) => seekToClientX(ev.clientX)
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  const isThick = variant === 'thick'

  return (
    <div
      ref={barRef}
      onPointerDown={onPointerDown}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      role="slider"
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.floor(duration)}
      aria-valuenow={Math.floor(currentTime)}
      tabIndex={0}
      className={cn(
        'group relative w-full cursor-pointer touch-none',
        isThick ? 'h-1.5 py-1' : 'h-[3px] hover:h-[5px]',
        'transition-[height]',
        className,
      )}
    >
      <div className={cn('absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-border-default', isThick ? 'h-1.5' : 'h-full')}>
        <div className="absolute inset-y-0 left-0 bg-text-muted/40" style={{ width: `${bufPct}%` }} />
        <div className="absolute inset-y-0 left-0 bg-primary group-hover:bg-primary" style={{ width: `${pct}%` }} />
      </div>
      {(isThick || hovering) && (
        <div
          className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-glow-green"
          style={{ left: `${pct}%` }}
        />
      )}
    </div>
  )
}
