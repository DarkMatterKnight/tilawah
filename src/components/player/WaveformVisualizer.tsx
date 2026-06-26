import { useMemo } from 'react'
import { cn } from '@/lib/cn'

interface WaveformVisualizerProps {
  isPlaying: boolean
  bars?: number
  className?: string
}

/**
 * Pure-CSS waveform — N bars animating their height while playing. Not real
 * Web Audio analysis (intentionally lightweight); deterministic per-bar phase.
 */
export function WaveformVisualizer({ isPlaying, bars = 20, className }: WaveformVisualizerProps) {
  const phases = useMemo(
    () =>
      Array.from({ length: bars }, (_, i) => ({
        delay: (i % 7) * 0.11,
        duration: 0.7 + ((i * 37) % 60) / 100,
        rest: 0.3 + ((i * 53) % 50) / 100, // static scaleY when paused
      })),
    [bars],
  )

  return (
    <div className={cn('flex h-12 items-stretch justify-center gap-[3px]', className)} aria-hidden="true">
      {phases.map((p, i) => (
        <span
          key={i}
          className="w-1 self-center rounded-full bg-gradient-to-t from-primary-dim to-primary"
          style={{
            height: '100%',
            transformOrigin: 'center',
            transform: isPlaying ? undefined : `scaleY(${p.rest})`,
            opacity: isPlaying ? 1 : 0.45,
            animation: isPlaying ? `eq-bar ${p.duration}s ease-in-out ${p.delay}s infinite` : 'none',
          }}
        />
      ))}
    </div>
  )
}
