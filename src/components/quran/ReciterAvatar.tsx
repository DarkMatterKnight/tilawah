import { useState } from 'react'
import { GeometricAvatar } from './GeometricAvatar'
import { reciterImageUrl } from '@/data/reciterImages'
import { cn } from '@/lib/cn'

interface ReciterAvatarProps {
  name: string
  size?: number
  className?: string
  /** initials in the geometric fallback */
  showInitials?: boolean
}

/**
 * A reciter's real photo (from /public/reciters) when one is mapped and loads,
 * otherwise the deterministic geometric avatar. No layout shift either way.
 */
export function ReciterAvatar({ name, size = 96, className, showInitials = false }: ReciterAvatarProps) {
  const url = reciterImageUrl(name)
  const [failed, setFailed] = useState(false)

  if (!url || failed) {
    return <GeometricAvatar seed={name} size={size} showInitials={showInitials} className={className} />
  }

  return (
    <img
      src={url}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn('rounded-full bg-bg-elevated object-cover', className)}
      style={{ width: size, height: size }}
    />
  )
}
