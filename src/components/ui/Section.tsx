import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useT } from '@/i18n'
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
  const t = useT()
  return (
    <section className={cn('mt-10', className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-text-primary">
          {dot && <span className="h-2 w-2 rounded-full bg-primary shadow-glow-green" />}
          {title}
        </h2>
        {seeAllTo && (
          <Link
            to={seeAllTo}
            className="group flex shrink-0 items-center gap-1 text-xs font-semibold text-text-secondary transition-colors hover:text-primary"
          >
            {t('common.seeAll')}
            <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" />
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
