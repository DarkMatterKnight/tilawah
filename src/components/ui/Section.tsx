import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'

interface SectionProps {
  title: string
  /** small green status dot before the title */
  dot?: boolean
  seeAllTo?: string
  children: React.ReactNode
  className?: string
}

export function Section({ title, dot, seeAllTo, children, className }: SectionProps) {
  return (
    <section className={cn('mt-8', className)}>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-text-primary">
          {dot && <span className="h-2 w-2 rounded-full bg-primary shadow-glow-green" />}
          {title}
        </h2>
        {seeAllTo && (
          <Link to={seeAllTo} className="text-xs font-medium text-text-secondary transition-colors hover:text-primary">
            See All
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

/** Horizontal, snap-scrolling carousel row. */
export function HScroll({ children }: { children: React.ReactNode }) {
  return (
    <div className="scrollbar-none -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">{children}</div>
  )
}
