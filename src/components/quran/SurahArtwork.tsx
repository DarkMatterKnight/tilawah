import { useMemo } from 'react'
import { surahArtwork, polygonPoints } from '@/lib/geometry'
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
 * A refined, deterministic Islamic motif per surah: an 8-point khatam star
 * framed by an octagon, on a jewel-tone gradient. Same motif for all 114 so the
 * set feels like a cohesive collection; palette + rotation vary by number.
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
  const rid = `sg-${surahNumber}`

  // 8 outer star points (for the decorative dots)
  const dots = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2
    return { x: 50 + 38 * Math.cos(a), y: 50 + 38 * Math.sin(a) }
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
        <radialGradient id={rid} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor={cfg.stroke} stopOpacity="0.16" />
          <stop offset="100%" stopColor={cfg.stroke} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="100" height="100" rx={rounded ? 14 : 0} fill={`url(#${gid})`} />
      <rect width="100" height="100" rx={rounded ? 14 : 0} fill={`url(#${rid})`} />

      <g transform={`rotate(${cfg.rotation} 50 50)`} fill="none" strokeLinejoin="round">
        {/* outer octagon frame */}
        <polygon points={polygonPoints(50, 50, 43, 8, Math.PI / 8)} stroke={cfg.frame} strokeWidth="1" />
        {/* 8-point khatam star = two overlapping squares */}
        <polygon points={polygonPoints(50, 50, 37, 4, 0)} stroke={cfg.stroke} strokeWidth="1.4" opacity="0.95" />
        <polygon points={polygonPoints(50, 50, 37, 4, Math.PI / 4)} stroke={cfg.stroke} strokeWidth="1.4" opacity="0.95" />
        {/* inner octagon */}
        <polygon
          points={polygonPoints(50, 50, 16, 8, Math.PI / 8)}
          stroke={cfg.stroke}
          strokeWidth="1"
          fill={cfg.stroke}
          fillOpacity="0.08"
        />
        {/* point dots */}
        {dots.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r="1.1" fill={cfg.stroke} opacity="0.7" />
        ))}
      </g>

      {showNumber && (
        <text
          x="50"
          y="52.5"
          dominantBaseline="central"
          textAnchor="middle"
          fontSize="17"
          fontWeight="600"
          fill={cfg.stroke}
          fontFamily="'Noto Naskh Arabic', serif"
        >
          {toArabicIndic(surahNumber)}
        </text>
      )}
    </svg>
  )
}
