import { useMemo } from 'react'
import { PALETTES, paletteOf } from '@/data/covers'
import { firstUnread, hasPage, type Runs } from '@/lib/khatam'
import { firstOn, PAGE_COUNT } from '@/lib/pages'
import { useLang } from '@/lib/router'
import { useView } from '@/state/view'

/**
 * A closed Mushaf standing on a shelf, seen from the edge of its pages. Each
 * page read takes the colour of its surah, from the front cover on the right.
 */
export function MushafEdge({ pages, read, className = 'h-32' }: { pages: Runs; read: number; className?: string }) {
  const { t } = useLang()
  const dark = useView((s) => s.dark)
  const painted = useMemo(() => {
    const at = (p: number) => `${((p / PAGE_COUNT) * 100).toFixed(3)}%`
    const stops: string[] = []
    let from = 0
    let colour = ''
    for (let p = 1; p <= PAGE_COUNT + 1; p++) {
      const palette = p <= PAGE_COUNT && hasPage(pages, p) ? PALETTES[paletteOf(firstOn(p)[0])] : null
      const next = palette ? (dark ? palette.glow : palette.accent) : 'transparent'
      if (p > 1 && next !== colour) {
        stops.push(`${colour} ${at(from)} ${at(p - 1)}`)
        from = p - 1
      }
      colour = next
    }
    if (from < PAGE_COUNT) stops.push(`${colour} ${at(from)} 100%`)
    return `linear-gradient(to left, ${stops.join(', ')})`
  }, [pages, dark])
  const place = Math.min(PAGE_COUNT, firstUnread(pages))
  return (
    <div role="img" aria-label={t('pagesRead', { n: read })} dir="rtl" className={`edge ${className}`}>
      <span className="edge-board" />
      <span className="edge-pages">
        <span className="edge-paint" style={{ backgroundImage: painted }} />
        <span className="edge-lines" />
        {read > 0 && <span className="edge-ribbon" style={{ insetInlineStart: `${((place - 0.5) / PAGE_COUNT) * 100}%` }} />}
      </span>
      <span className="edge-board" />
    </div>
  )
}
