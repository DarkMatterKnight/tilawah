import { Volume2, Volume1, VolumeX } from 'lucide-react'
import { usePlayerStore } from '@/store/playerStore'
import { cn } from '@/lib/cn'

/** Horizontal volume control with a mute toggle. */
export function VolumeSlider({ className }: { className?: string }) {
  const volume = usePlayerStore((s) => s.volume)
  const muted = usePlayerStore((s) => s.muted)
  const setVolume = usePlayerStore((s) => s.setVolume)
  const toggleMute = usePlayerStore((s) => s.toggleMute)

  const effective = muted ? 0 : volume
  const Icon = effective === 0 ? VolumeX : effective < 0.5 ? Volume1 : Volume2

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <button
        onClick={toggleMute}
        aria-label={muted ? 'Unmute' : 'Mute'}
        className="text-text-secondary transition-colors hover:text-text-primary"
      >
        <Icon size={18} />
      </button>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={effective}
        onChange={(e) => setVolume(Number(e.target.value))}
        aria-label="Volume"
        className="h-1 w-24 cursor-pointer appearance-none rounded-full bg-border-default accent-primary
          [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:appearance-none
          [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-text-primary"
        style={{
          background: `linear-gradient(to right, rgb(var(--c-primary)) ${effective * 100}%, rgb(var(--c-border)) ${effective * 100}%)`,
        }}
      />
    </div>
  )
}
