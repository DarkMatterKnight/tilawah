import { useEffect, useId, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react'
import { create } from 'zustand'
import { colours, coverShape, PALETTES, paletteOf } from '@/data/covers'
import { getSurah } from '@/data/surahs'
import { useView } from '@/state/view'
import type { GrainientProps } from './reactbits/Grainient'

/**
 * Only one cover moves at a time, however many are on screen: the one that
 * matters most. The rest show a still made from the same effect.
 */
const useMoving = create<{ wanting: { id: string; weight: number }[] }>(() => ({ wanting: [] }))

const calm = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches ||
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true

let effect: Promise<ComponentType<GrainientProps> | null> | undefined
/** The effect is extra: if it can't load, the still cover simply stays. */
const loadEffect = () => (effect ??= import('./reactbits/Grainient').then((m) => m.default, () => null))

function Moving({ surah, weight }: { surah: number; weight: number }) {
  const id = useId()
  const dark = useView((s) => s.dark)
  const chosen = useMoving((s) => s.wanting.reduce((a, b) => (b.weight > a.weight ? b : a), { id: '', weight: -1 }).id === id)
  const [Effect, setEffect] = useState<ComponentType<GrainientProps> | null>(null)

  useEffect(() => {
    if (calm()) return
    let gone = false
    // Let the page settle first; the still is already showing.
    const timer = setTimeout(() => void loadEffect().then((E) => !gone && E && setEffect(() => E)), 400)
    useMoving.setState((s) => ({ wanting: [...s.wanting, { id, weight }] }))
    return () => {
      gone = true
      clearTimeout(timer)
      useMoving.setState((s) => ({ wanting: s.wanting.filter((w) => w.id !== id) }))
    }
  }, [id, weight])

  if (!Effect || !chosen) return null
  const palette = PALETTES[paletteOf(surah)]
  return (
    <div key={`${surah}-${dark}`} className="cover-live" data-moving>
      <Effect
        {...coverShape(surah)}
        colors={dark ? palette.dark : palette.light}
        speed={0.45}
        intro={false}
        interactive={false}
        grainAmount={0.02}
        dpr={1}
        style={{ position: 'absolute', inset: 0 }}
      />
    </div>
  )
}

interface CoverProps {
  surah: number
  /** Higher wins when several covers could move; leave out for a still. */
  moving?: number
  className?: string
  children?: ReactNode
}

export function Cover({ surah, moving, className = '', children }: CoverProps) {
  return (
    <div
      className={`cover ${colours(surah)} ${className}`}
      style={{ '--still-light': `url(/covers/${surah}-light.webp)`, '--still-dark': `url(/covers/${surah}-dark.webp)` } as CSSProperties}
    >
      {moving !== undefined && <Moving surah={surah} weight={moving} />}
      {children}
    </div>
  )
}

/** The surah's name, as large as its cover allows. */
export function CoverName({ surah, most = 34, className = '' }: { surah: number; most?: number; className?: string }) {
  const name = getSurah(surah)!.nameArabic
  return (
    <p
      lang="ar"
      dir="rtl"
      aria-hidden
      className={`whitespace-nowrap text-center font-quran leading-[1.6] ${className}`}
      // A hamza below the line (الإخلاص) needs room, or it touches what follows.
      style={{ fontSize: `${Math.min(most, 175 / name.length)}cqi`, paddingBottom: name.includes('إ') ? '0.28em' : undefined }}
    >
      {name}
    </p>
  )
}

/** A small square of the surah's colours, with its number. */
export function Swatch({ surah, children, className = 'h-11 w-11 text-sm' }: { surah: number; children?: ReactNode; className?: string }) {
  return (
    <span
      className={`swatch ${colours(surah)} flex shrink-0 items-center justify-center rounded-sm font-medium tabular-nums ${className}`}
      style={{ '--turn': `${coverShape(surah).angle}deg` } as CSSProperties}
    >
      {children}
    </span>
  )
}
