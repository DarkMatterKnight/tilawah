import { cn } from '@/lib/cn'

/** A thin gold line with a central diamond — used as a section divider. */
export function ArabescDivider({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 12"
      preserveAspectRatio="none"
      className={cn('h-3 w-full text-gold-muted', className)}
      aria-hidden="true"
    >
      <line x1="10" y1="6" x2="104" y2="6" stroke="currentColor" strokeWidth="1" />
      <path d="M120 1 L126 6 L120 11 L114 6 Z" fill="#C9A84C" />
      <circle cx="108" cy="6" r="1.5" fill="#C9A84C" />
      <circle cx="132" cy="6" r="1.5" fill="#C9A84C" />
      <line x1="136" y1="6" x2="230" y2="6" stroke="currentColor" strokeWidth="1" />
    </svg>
  )
}

/** Decorative arabesque corner line-art for the hero (gold, faint). */
export function ArabescCorner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={cn('text-gold', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      aria-hidden="true"
    >
      <path d="M200 0 C150 0 120 30 120 70 C120 100 140 120 170 120 C150 110 140 95 140 75 C140 45 165 24 200 24 Z" />
      <path d="M200 40 C170 40 150 60 150 90 C150 110 162 122 182 122" opacity="0.6" />
      <circle cx="120" cy="70" r="3" />
      <path d="M200 70 C185 70 175 82 175 98" opacity="0.4" />
    </svg>
  )
}
