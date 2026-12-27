import { useState, type CSSProperties } from 'react'
import { clock } from '@/lib/i18n'
import { useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'

/** Where the recitation is. While dragging, it follows the finger, not the sound. */
export function Scrubber({ times = 'beside' }: { times?: 'beside' | 'below' }) {
  const { lang, t } = useLang()
  const position = usePlayer((s) => s.position)
  const duration = usePlayer((s) => s.duration)
  const [drag, setDrag] = useState<number | null>(null)
  const value = drag ?? position
  const commit = () => {
    if (drag === null) return
    player.seek(drag)
    setDrag(null)
  }
  const slider = (
    <input
      type="range"
      className="slider"
      min={0}
      max={duration || 1}
      step={1}
      value={value}
      disabled={!duration}
      style={{ '--fill': `calc(7px + ${duration ? value / duration : 0} * (100% - 14px))` } as CSSProperties}
      aria-label={t('position')}
      aria-valuetext={`${clock(value, lang)} / ${clock(duration, lang)}`}
      onChange={(e) => setDrag(Number(e.target.value))}
      onPointerUp={commit}
      onKeyUp={commit}
      onBlur={commit}
    />
  )
  const start = <span className="min-w-9">{clock(value, lang)}</span>
  const end = <span className="min-w-9 text-end">{clock(duration, lang)}</span>
  return times === 'below' ? (
    <div dir="ltr" className="text-xs tabular-nums">
      {slider}
      <div className="mt-1 flex justify-between">
        {start}
        {end}
      </div>
    </div>
  ) : (
    <div dir="ltr" className="flex items-center gap-2.5 text-xs tabular-nums text-soft">
      {start}
      {slider}
      {end}
    </div>
  )
}
