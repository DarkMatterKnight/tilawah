import { Link, NavLink, useLocation } from 'react-router-dom'
import { Search, Settings, ChevronRight } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getSurah } from '@/data/surahs'
import { useSettingsStore } from '@/store/settingsStore'
import { reciterDisplayName } from '@/lib/displayName'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

interface Crumb {
  label: string
  to?: string
}

function useBreadcrumbs(): Crumb[] {
  const { pathname } = useLocation()
  const { reciters } = useReciters()
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  const parts = pathname.split('/').filter(Boolean)
  const crumbs: Crumb[] = [{ label: t('nav.home'), to: '/' }]
  if (parts.length === 0) return crumbs

  const [section, param] = parts
  switch (section) {
    case 'reciters':
      crumbs.push({ label: t('nav.reciters') })
      break
    case 'reciter': {
      crumbs.push({ label: t('nav.reciters'), to: '/reciters' })
      const r = param ? findReciterById(reciters, Number(param)) : null
      crumbs.push({ label: r ? reciterDisplayName(r, lang) : t('nav.reciters') })
      break
    }
    case 'surahs':
      crumbs.push({ label: t('nav.surahs') })
      break
    case 'surah': {
      crumbs.push({ label: t('nav.surahs'), to: '/surahs' })
      const s = param ? getSurah(Number(param)) : null
      crumbs.push({ label: s ? (lang === 'ar' ? s.nameArabic : s.nameTransliteration) : t('nav.surahs') })
      break
    }
    case 'favorites':
      crumbs.push({ label: t('nav.favorites') })
      break
    case 'recent':
      crumbs.push({ label: t('nav.recent') })
      break
    case 'famous':
      crumbs.push({ label: t('nav.famous') })
      break
    case 'juz':
      crumbs.push({ label: t('juz.title', { n: param ?? '' }).trim() })
      break
    case 'search':
      crumbs.push({ label: t('nav.search') })
      break
    default:
      crumbs.push({ label: section })
  }
  return crumbs
}

export function TopNav() {
  const crumbs = useBreadcrumbs()
  const t = useT()
  const openSearch = useUIStore((s) => s.openSearch)

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 bg-bg-base/60 px-4 backdrop-blur-xl shadow-[0_1px_0_rgba(255,255,255,0.03)] sm:px-6">
      <nav className="flex min-w-0 items-center gap-1.5 text-sm" aria-label="Breadcrumb">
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

      <div className="flex shrink-0 items-center gap-1">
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
