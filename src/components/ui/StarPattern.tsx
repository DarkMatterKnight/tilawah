import { cn } from '@/lib/cn'

/**
 * Tiling 8-pointed star geometric pattern, rendered as a faint SVG background.
 * Used behind the sidebar / hero at very low opacity for Islamic texture.
 */
export function StarPattern({ className }: { className?: string }) {
  return (
    <svg className={cn('pointer-events-none absolute inset-0 h-full w-full', className)} aria-hidden="true">
      <defs>
        <pattern id="sama-stars" width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(0)">
          <g fill="none" stroke="currentColor" strokeWidth="1">
            <polygon points="30,4 36,18 50,18 39,28 44,42 30,34 16,42 21,28 10,18 24,18" />
            <polygon points="30,16 33,24 41,24 35,30 38,38 30,33 22,38 25,30 19,24 27,24" opacity="0.5" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#sama-stars)" />
    </svg>
  )
}
