import { LoaderCircle, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import { useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'

/** Previous, play, next: in the same order in every language. */
export function Transport({ large }: { large?: boolean }) {
  const { t } = useLang()
  const status = usePlayer((s) => s.status)
  const active = status === 'playing' || status === 'loading'
  const side = large ? 'on-cover-icon h-14 w-14' : 'icon-btn'
  const icon = large ? 28 : 20
  return (
    <div dir="ltr" className={`flex items-center justify-center ${large ? 'gap-6' : 'gap-1'}`}>
      <button className={side} onClick={player.previous} aria-label={t('previousSurah')}>
        <SkipBack size={icon} fill="currentColor" />
      </button>
      <button
        className={`flex items-center justify-center rounded-full transition-opacity hover:opacity-90 ${large ? 'on-cover h-[4.5rem] w-[4.5rem] !px-0 !rounded-full' : 'h-12 w-12 bg-accent text-on-accent'}`}
        onClick={player.toggle}
        aria-label={t(active ? 'pause' : 'play')}
      >
        {status === 'loading' ? (
          <LoaderCircle size={large ? 30 : 22} className="spin" aria-label={t('loading')} />
        ) : active ? (
          <Pause size={large ? 30 : 22} fill="currentColor" />
        ) : (
          <Play size={large ? 30 : 22} fill="currentColor" className="translate-x-px" />
        )}
      </button>
      <button className={side} onClick={() => player.step(1)} aria-label={t('nextSurah')}>
        <SkipForward size={icon} fill="currentColor" />
      </button>
    </div>
  )
}
