import { useRef } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Search, Settings, ChevronRight } from 'lucide-react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { useUIStore } from '@/store/uiStore'
import { useBreadcrumbs } from '@/hooks/useBreadcrumbs'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

export function TopNav() {
  const crumbs = useBreadcrumbs()
  const t = useT()
  const openSearch = useUIStore((s) => s.openSearch)
  const scope = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      gsap.from('.topnav-reveal', { opacity: 0, y: -6, duration: 0.4, stagger: 0.05, ease: 'power2.out' })
    },
    { scope },
  )

  return (
    <header
      ref={scope}
      className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 bg-bg-base/60 px-4 backdrop-blur-xl shadow-[0_1px_0_rgba(255,255,255,0.03)] sm:px-6"
    >
      <nav className="topnav-reveal flex min-w-0 items-center gap-1.5 text-sm" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <span key={i} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <ChevronRight size={14} className="shrink-0 text-text-muted rtl:rotate-180" />}
            {c.to ? (
              <Link to={c.to} className="truncate text-text-secondary transition-colors hover:text-text-primary">
                {c.label}
              </Link>
            ) : (
              <span className="truncate font-medium text-text-primary">{c.label}</span>
            )}
          </span>
        ))}
      </nav>

      <div className="topnav-reveal flex shrink-0 items-center gap-1">
        <button
          onClick={openSearch}
          aria-label={t('nav.search')}
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
        >
          <Search size={18} />
        </button>
        <NavLink
          to="/settings"
          aria-label={t('settings.title')}
          className={({ isActive }) =>
            cn(
              'flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-bg-elevated hover:text-text-primary',
              isActive ? 'text-primary' : 'text-text-secondary',
            )
          }
        >
          <Settings size={18} />
        </NavLink>
      </div>
    </header>
  )
}
