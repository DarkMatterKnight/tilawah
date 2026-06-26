import { useMemo } from 'react'
import { hashCode, seededRandom, starPoints, polygonPoints, initials } from '@/lib/geometry'
import { cn } from '@/lib/cn'

interface GeometricAvatarProps {
  seed: string
  /** pixel size */
  size?: number
  className?: string
  showInitials?: boolean
}

/**
 * Deterministic geometric avatar generated entirely from a seed string
 * (e.g. a reciter's name). No images. An 8-point star tessellation with a
 * seeded palette and optional initials.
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
    const useGold = rng() > 0.5
    return {
      hue,
      hue2: (hue + 30) % 360,
      stroke: useGold ? '#C9A84C' : '#1DB88A',
      rot: rng() * Math.PI,
      inner: 18 + rng() * 8,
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
          <stop offset="0%" stopColor={`hsl(${cfg.hue}, 30%, 20%)`} />
          <stop offset="100%" stopColor={`hsl(${cfg.hue2}, 36%, 10%)`} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="50" fill={`url(#${gid})`} />
      <g fill="none" stroke={cfg.stroke} strokeWidth="1" opacity="0.6">
        <polygon points={starPoints(50, 50, 34, cfg.inner, 8, cfg.rot)} />
        <polygon points={starPoints(50, 50, 34, cfg.inner, 8, cfg.rot + Math.PI / 8)} opacity="0.5" />
        <polygon points={polygonPoints(50, 50, 14, 8, cfg.rot)} opacity="0.45" />
      </g>
      {showInitials && (
        <text
          x="50"
          y="50"
          dominantBaseline="central"
          textAnchor="middle"
          fontSize="22"
          fontWeight="700"
          fill="#F0EDE8"
          fontFamily="Inter, sans-serif"
        >
          {initials(seed)}
        </text>
      )}
    </svg>
  )
}
