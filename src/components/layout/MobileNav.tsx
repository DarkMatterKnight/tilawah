import { useRef } from 'react'
import { NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { MOBILE_NAV } from './navItems'
import { useUIStore } from '@/store/uiStore'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

/** Bottom tab navigation shown on mobile in place of the sidebar. */
export function MobileNav() {
  const openSearch = useUIStore((s) => s.openSearch)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const t = useT()
  const scope = useRef<HTMLElement>(null)

  const isActivePath = (to: string) =>
    to === '/' ? pathname === '/' : pathname.startsWith(to)

  useGSAP(
    () => {
      gsap.from(scope.current, { opacity: 0, y: 16, duration: 0.4, ease: 'power2.out' })
    },
    { scope },
  )

  return (
    <nav
      ref={scope}
      className="fixed inset-x-0 bottom-0 z-40 h-nav-safe border-t border-border-subtle bg-bg-surface/90 pb-safe backdrop-blur-2xl lg:hidden"
    >
      {/* faint top glow line */}
      <span className="pointer-events-none absolute inset-x-0 -top-px h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
      <div className="flex h-16 items-stretch">
        {MOBILE_NAV.map(({ to, labelKey, icon: Icon }) => {
          const label = t(labelKey)
          const isSearch = to === '/search'
          const active = isSearch ? pathname.startsWith('/search') : isActivePath(to)

          const content = (
            <span className="relative flex flex-1 flex-col items-center justify-center gap-1">
              {active && (
                <motion.span
                  layoutId="mobile-nav-active"
                  transition={{ type: 'spring', stiffness: 500, damping: 34 }}
                  className="absolute -top-px h-[3px] w-9 rounded-full bg-primary shadow-glow-green"
                />
              )}
              <motion.span
                animate={{ scale: active ? 1.08 : 1, y: active ? -1 : 0 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                className={cn('transition-colors', active ? 'text-primary' : 'text-text-muted')}
              >
                <Icon size={22} fill={active && !isSearch ? 'currentColor' : 'none'} strokeWidth={active ? 2.2 : 2} />
              </motion.span>
              <span className={cn('text-[10px] font-medium transition-colors', active ? 'text-primary' : 'text-text-muted')}>
                {label}
              </span>
            </span>
          )

          if (isSearch) {
            return (
              <button
                key={to}
                onClick={() => {
                  openSearch()
                  navigate('/search')
                }}
                className="flex flex-1 active:scale-95"
                aria-label={label}
              >
                {content}
              </button>
            )
          }
          return (
            <NavLink key={to} to={to} end={to === '/'} className="flex flex-1 active:scale-95" aria-label={label}>
              {content}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}
