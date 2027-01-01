import { findPassage } from '@/data/aliases'

type More = typeof import('@/pages/more')
let more: More | null = null
let loading: Promise<More> | undefined

export const getMore = () => more
export const loadMore = () =>
  (loading ??= import('@/pages/more').then(
    (m) => (more = m),
    (error) => {
      loading = undefined // it may load next time
      throw error
    },
  ))

const SECTIONS = ['about', 'library', 'search', 'settings', 'juz', 'khatam', 'privacy', 'memorise', 'teaching', 'riwayat', 'short-surahs', 'mushaf']
/** Whether an address is one of those pages. */
export const needsMore = (path: string) => {
  const [, section, id, extra] = path.split('/')
  return SECTIONS.includes(section) || (section === 'reciter' && !!id && extra !== undefined) || !!findPassage(section)
}
