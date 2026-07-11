import { useMemo } from 'react'
import { hashCode, seededRandom, polygonPoints, initials, motifAccent } from '@/lib/geometry'
import { cn } from '@/lib/cn'

interface GeometricAvatarProps {
  seed: string
  /** pixel size */
  size?: number
  className?: string
  showInitials?: boolean
}

/**
 * Deterministic geometric avatar from a seed (e.g. a reciter's name) — a jewel
 * gradient with a refined 8-fold star ring and optional initials. Used as the
 * fallback when a reciter photo isn't available.
 */
export function GeometricAvatar({
  seed,
  size = 96,
  className,
  showInitials = true,
}: GeometricAvatarProps) {
  const cfg = useMemo(() => {
    const rng = seededRandom(hashCode(seed))
    const hue = Math.floor(rng() * 360)
    const gold = rng() > 0.5
    return {
      from: `hsl(${hue}, 42%, 22%)`,
      to: `hsl(${(hue + 28) % 360}, 56%, 11%)`,
      stroke: motifAccent(!gold),
      rot: rng() * 45,
    }
  }, [seed])

  const gid = `av-${hashCode(seed)}`

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={cn('select-none', className)}
      role="img"
      aria-label="Reciter avatar"
    >
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={cfg.from} />
          <stop offset="100%" stopColor={cfg.to} />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="50" fill={`url(#${gid})`} />
      <g transform={`rotate(${cfg.rot} 50 50)`} fill="none" stroke={cfg.stroke} strokeLinejoin="round">
        <polygon points={polygonPoints(50, 50, 34, 4, 0)} strokeWidth="1.1" opacity="0.55" />
        <polygon points={polygonPoints(50, 50, 34, 4, Math.PI / 4)} strokeWidth="1.1" opacity="0.55" />
        <circle cx="50" cy="50" r="40" strokeWidth="0.8" opacity="0.25" />
      </g>
      {showInitials && (
        <text
          x="50"
          y="50"
          dominantBaseline="central"
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          fill="#F5F1E8"
          fontFamily="Inter, sans-serif"
        >
          {initials(seed)}
        </text>
      )}
    </svg>
  )
}
