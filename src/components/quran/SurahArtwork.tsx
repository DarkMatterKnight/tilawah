import { useMemo } from 'react'
import { surahArtwork, starPoints, polygonPoints } from '@/lib/geometry'
import { toArabicIndic } from '@/lib/arabic'
import { cn } from '@/lib/cn'

interface SurahArtworkProps {
  surahNumber: number
  size?: number
  className?: string
  showNumber?: boolean
  rounded?: boolean
}

/**
 * One of 114 deterministic geometric thumbnails, generated purely from the
 * surah number. Concentric seeded polygons + optional star, gold/green stroke.
 */
export function SurahArtwork({
  surahNumber,
  size = 48,
  className,
  showNumber = true,
  rounded = true,
}: SurahArtworkProps) {
  const cfg = useMemo(() => surahArtwork(surahNumber), [surahNumber])
  const gid = `sa-${surahNumber}`

  const rings = Array.from({ length: cfg.rings }, (_, i) => {
    const radius = 40 - i * (28 / cfg.rings)
    return cfg.hasStar && i === 0
      ? starPoints(50, 50, radius, radius * 0.55, cfg.starPoints, cfg.rotation)
      : polygonPoints(50, 50, radius, cfg.sides, cfg.rotation + i * 0.4)
  })

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={cn('select-none', className)}
      role="img"
      aria-label={`Surah ${surahNumber} artwork`}
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={cfg.from} />
          <stop offset="100%" stopColor={cfg.to} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx={rounded ? 12 : 0} fill={`url(#${gid})`} />
      <g fill="none" stroke={cfg.stroke} strokeWidth="1" opacity="0.55">
        {rings.map((pts, i) => (
          <polygon key={i} points={pts} opacity={1 - i * 0.18} />
        ))}
      </g>
      {showNumber && (
        <text
          x="50"
          y="52"
          dominantBaseline="central"
          textAnchor="middle"
          fontSize="20"
          fontWeight="600"
          fill={cfg.stroke}
          fontFamily="'Noto Naskh Arabic', serif"
          opacity="0.9"
        >
          {toArabicIndic(surahNumber)}
        </text>
      )}
    </svg>
  )
}
