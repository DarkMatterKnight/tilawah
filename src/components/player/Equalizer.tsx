import { cn } from '@/lib/cn'

/** Three animated bars indicating the currently-playing item. */
export function Equalizer({ className, animate = true }: { className?: string; animate?: boolean }) {
  return (
    <span
      className={cn('inline-flex h-4 items-end gap-[2px] text-primary', className)}
      aria-hidden="true"
    >
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="eq-bar"
          style={{
            animationDelay: `${i * 0.18}s`,
            animationPlayState: animate ? 'running' : 'paused',
          }}
        />
      ))}
    </span>
  )
}
