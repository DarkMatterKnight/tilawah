import { Home, Mic2, BookOpen, Heart, Clock, Search } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const MAIN_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/reciters', label: 'Browse Reciters', icon: Mic2 },
  { to: '/surahs', label: 'Surahs', icon: BookOpen },
  { to: '/favorites', label: 'Favorites', icon: Heart },
  { to: '/recent', label: 'Recently Played', icon: Clock },
]

export const MOBILE_NAV: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/reciters', label: 'Reciters', icon: Mic2 },
  { to: '/surahs', label: 'Surahs', icon: BookOpen },
  { to: '/favorites', label: 'Favorites', icon: Heart },
  { to: '/search', label: 'Search', icon: Search },
]
