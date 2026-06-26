import { Home, Mic2, BookOpen, Heart, Clock, Search } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { TranslationKey } from '@/i18n'

export interface NavItem {
  to: string
  labelKey: TranslationKey
  icon: LucideIcon
}

export const MAIN_NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home },
  { to: '/reciters', labelKey: 'nav.browseReciters', icon: Mic2 },
  { to: '/surahs', labelKey: 'nav.surahs', icon: BookOpen },
  { to: '/favorites', labelKey: 'nav.favorites', icon: Heart },
  { to: '/recent', labelKey: 'nav.recent', icon: Clock },
]

export const MOBILE_NAV: NavItem[] = [
  { to: '/', labelKey: 'nav.home', icon: Home },
  { to: '/reciters', labelKey: 'nav.reciters', icon: Mic2 },
  { to: '/surahs', labelKey: 'nav.surahs', icon: BookOpen },
  { to: '/favorites', labelKey: 'nav.favorites', icon: Heart },
  { to: '/search', labelKey: 'nav.search', icon: Search },
]
