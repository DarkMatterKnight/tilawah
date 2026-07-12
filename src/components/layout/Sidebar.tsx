import { useRef } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { Settings } from 'lucide-react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { MAIN_NAV } from './navItems'
import { StarPattern } from '@/components/ui/StarPattern'
import { PrayerWidget } from '@/components/ui/PrayerWidget'
import { useFavoritesStore } from '@/store/favoritesStore'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getSurah } from '@/data/surahs'
import { useSettingsStore } from '@/store/settingsStore'
import { reciterDisplayName } from '@/lib/displayName'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

export function Sidebar() {
  const reciterIds = useFavoritesStore((s) => s.reciterIds)
  const surahNumbers = useFavoritesStore((s) => s.surahNumbers)
  const { reciters } = useReciters()
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  const scope = useRef<HTMLElement>(null)

  // One entrance, on real app load only (Sidebar lives outside the router
  // Outlet, so it never remounts on navigation) — establishes the nav as the
  // anchor of the app, not decoration.
  useGSAP(
    () => {
      gsap.from('.sidebar-reveal', {
        opacity: 0,
        y: 8,
        duration: 0.5,
        stagger: 0.05,
        ease: 'power2.out',
      })
    },
    { scope },
  )

  return (
    <aside
      ref={scope}
      className="relative hidden h-full w-60 shrink-0 flex-col border-e border-border-subtle bg-bg-surface lg:flex"
    >
      <StarPattern className="text-gold opacity-[0.03]" />

      {/* Logo */}
      <Link to="/" className="sidebar-reveal relative z-10 flex flex-col px-6 pb-7 pt-8">
        <span dir="rtl" className="font-naskh text-3xl leading-none text-gold">
          تلاوة
        </span>
        <span className="mt-2 text-[11px] font-semibold uppercase tracking-[0.35em] text-text-muted">
          Tilawah
        </span>
      </Link>

      {/* Main nav */}
      <nav className="relative z-10 flex flex-col gap-0.5 px-3">
        {MAIN_NAV.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'sidebar-reveal flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                isActive
                  ? 'bg-bg-elevated font-semibold text-primary'
                  : 'text-text-secondary hover:text-text-primary',
              )
            }
          >
            <Icon size={18} strokeWidth={2} />
            {t(labelKey)}
          </NavLink>
        ))}
      </nav>

      {/* Library */}
      <div className="relative z-10 mt-7 flex min-h-0 flex-1 flex-col px-3">
        <h2 className="sidebar-reveal px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-text-muted">
          {t('sidebar.library')}
        </h2>
        <div className="scrollbar-custom flex-1 overflow-y-auto pe-1">
          {reciterIds.length === 0 && surahNumbers.length === 0 && (
            <p className="px-3 py-2 text-xs leading-relaxed text-text-muted">
              {t('sidebar.libraryEmpty')}
            </p>
          )}

          {reciterIds.map((id) => {
            const r = findReciterById(reciters, id)
            return (
              <Link
                key={`r-${id}`}
                to={`/reciter/${id}`}
                dir="auto"
                className="block truncate rounded-lg px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
              >
                {r ? reciterDisplayName(r, lang) : `Reciter #${id}`}
              </Link>
            )
          })}

          {surahNumbers.map((n) => {
            const s = getSurah(n)
            if (!s) return null
            return (
              <Link
                key={`s-${n}`}
                to={`/surah/${n}`}
                dir="auto"
                className="block truncate rounded-lg px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
              >
                <span className="font-naskh">{s.nameArabic}</span>
                <span className="text-text-muted"> · {s.nameTransliteration}</span>
              </Link>
            )
          })}
        </div>

        {/* Footer: prayer widget + settings */}
        <div className="relative z-10 mt-2 border-t border-border-subtle pt-3">
          <PrayerWidget />
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              cn(
                'mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-bg-elevated hover:text-text-primary',
                isActive ? 'text-primary' : 'text-text-secondary',
              )
            }
          >
            <Settings size={18} strokeWidth={2} />
            {t('sidebar.settings')}
          </NavLink>
        </div>
      </div>
    </aside>
  )
}
