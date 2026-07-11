import { useLocation } from 'react-router-dom'
import { useReciters, findReciterById } from '@/hooks/useReciters'
import { getSurah } from '@/data/surahs'
import { useSettingsStore } from '@/store/settingsStore'
import { reciterDisplayName } from '@/lib/displayName'
import { useT } from '@/i18n'

export interface Crumb {
  label: string
  to?: string
}

/** Shared by TopNav's visual breadcrumb trail and the site-wide BreadcrumbList JSON-LD. */
export function useBreadcrumbs(): Crumb[] {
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
