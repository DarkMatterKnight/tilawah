import { NavLink, useNavigate } from 'react-router-dom'
import { MOBILE_NAV } from './navItems'
import { useUIStore } from '@/store/uiStore'
import { cn } from '@/lib/cn'

/** Bottom tab navigation shown on mobile in place of the sidebar. */
export function MobileNav() {
  const openSearch = useUIStore((s) => s.openSearch)
  const navigate = useNavigate()

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-stretch border-t border-border-subtle bg-bg-surface/95 backdrop-blur-xl lg:hidden">
      {MOBILE_NAV.map(({ to, label, icon: Icon }) => {
        const isSearch = to === '/search'
        if (isSearch) {
          return (
            <button
              key={to}
              onClick={() => {
                openSearch()
                navigate('/search')
              }}
              className="flex flex-1 flex-col items-center justify-center gap-1 text-text-muted"
              aria-label={label}
            >
              <Icon size={20} />
              <span className="text-[10px]">{label}</span>
            </button>
          )
        }
        return (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-1 flex-col items-center justify-center gap-1 transition-colors',
                isActive ? 'text-primary' : 'text-text-muted',
              )
            }
          >
            <Icon size={20} />
            <span className="text-[10px]">{label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
