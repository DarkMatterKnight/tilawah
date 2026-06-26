import { Link, useLocation } from 'react-router-dom'
import { Search, Settings, ChevronRight } from 'lucide-react'
import { useUIStore } from '@/store/uiStore'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getSurah } from '@/data/surahs'

interface Crumb {
  label: string
  to?: string
}

function useBreadcrumbs(): Crumb[] {
  const { pathname } = useLocation()
  const { reciters } = useReciters()
  const parts = pathname.split('/').filter(Boolean)
  const crumbs: Crumb[] = [{ label: 'Home', to: '/' }]
  if (parts.length === 0) return crumbs

  const [section, param] = parts
  switch (section) {
    case 'reciters':
      crumbs.push({ label: 'Reciters' })
      break
    case 'reciter': {
      crumbs.push({ label: 'Reciters', to: '/reciters' })
      const r = param ? findReciterById(reciters, Number(param)) : null
      crumbs.push({ label: r?.name ?? `Reciter` })
      break
    }
    case 'surahs':
      crumbs.push({ label: 'Surahs' })
      break
    case 'surah': {
      crumbs.push({ label: 'Surahs', to: '/surahs' })
      const s = param ? getSurah(Number(param)) : null
      crumbs.push({ label: s?.nameTransliteration ?? 'Surah' })
      break
    }
    case 'favorites':
      crumbs.push({ label: 'Favorites' })
      break
    case 'recent':
      crumbs.push({ label: 'Recently Played' })
      break
    case 'juz':
      crumbs.push({ label: `Juz ${param ?? ''}`.trim() })
      break
    case 'search':
      crumbs.push({ label: 'Search' })
      break
    default:
      crumbs.push({ label: section })
  }
  return crumbs
}

export function TopNav() {
  const crumbs = useBreadcrumbs()
  const openSearch = useUIStore((s) => s.openSearch)
  const openSettings = useUIStore((s) => s.openSettings)

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 bg-bg-base/60 px-4 backdrop-blur-xl shadow-[0_1px_0_rgba(255,255,255,0.03)] sm:px-6">
      <nav className="flex min-w-0 items-center gap-1.5 text-sm" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <span key={i} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <ChevronRight size={14} className="shrink-0 text-text-muted" />}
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
          aria-label="Search"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
        >
          <Search size={18} />
        </button>
        <button
          onClick={openSettings}
          aria-label="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
        >
          <Settings size={18} />
        </button>
      </div>
    </header>
  )
}
