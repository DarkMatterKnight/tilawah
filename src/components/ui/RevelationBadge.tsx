import type { RevelationType } from '@/types'
import { cn } from '@/lib/cn'

/** Meccan (gold) / Medinan (green) badge, with the Arabic label. */
export function RevelationBadge({
  type,
  className,
}: {
  type: RevelationType
  className?: string
}) {
  const isMeccan = type === 'Meccan'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-1 text-[11px] font-medium',
        isMeccan
          ? 'border-gold-muted/50 bg-gold/[0.06] text-gold-light'
          : 'border-primary-muted/60 bg-primary/[0.08] text-primary',
        className,
      )}
    >
      <span dir="rtl" className="font-naskh">
        {isMeccan ? 'مكية' : 'مدنية'}
      </span>
      <span className="text-text-muted">·</span>
      {type}
    </span>
  )
}
