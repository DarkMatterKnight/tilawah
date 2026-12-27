import { ChevronUp, Ellipsis, RotateCw } from 'lucide-react'
import { useState } from 'react'
import { getSurah } from '@/data/surahs'
import { useReciters } from '@/lib/reciters'
import { useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { openNowPlaying } from '@/state/view'
import { colours } from '@/data/covers'
import { Swatch } from './Cover'
import { PlayerOptions } from './PlayerOptions'
import { surahName } from './rows'
import { Scrubber } from './Scrubber'
import { Transport } from './Transport'

/** The player. Always in the same place, on every screen, once something plays. */
export function Dock() {
  const { lang, t } = useLang()
  const status = usePlayer((s) => s.status)
  const surah = getSurah(usePlayer((s) => s.surah))
  const found = useReciters((s) => s.byNarration.get(usePlayer.getState().narrationId))
  usePlayer((s) => s.narrationId)
  const failure = usePlayer((s) => s.failure)
  const [options, setOptions] = useState(false)
  if (status === 'idle' || !surah || !found) return null

  return (
    <section aria-label={t('player')} className={`${colours(surah.number)} border-t border-line bg-page`} data-status={status}>
      <div className="mx-auto max-w-[88rem] px-4 pt-1 sm:px-6">
        <Scrubber />
        <div className="grid h-[3.75rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-2 pb-1.5 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          {status === 'failed' ? (
            <p role="alert" className="text-sm leading-snug text-danger">
              {t(failure === 'offline' ? 'failedOffline' : 'failedSource')}
            </p>
          ) : (
            <button onClick={openNowPlaying} className="group flex min-w-0 items-center gap-3 text-start">
              <Swatch surah={surah.number} className="h-12 w-12">
                <ChevronUp size={22} />
              </Swatch>
              <span className="min-w-0">
                <span className="block truncate text-[0.9375rem] font-semibold leading-snug group-hover:underline">
                  {t('surahN', { name: surahName(surah, lang) })}
                </span>
                <span className="block truncate text-sm leading-snug text-soft">{found.reciter.name[lang]}</span>
              </span>
            </button>
          )}
          {status === 'failed' ? (
            <button className="btn-action px-4" onClick={player.retry}>
              <RotateCw size={18} />
              {t('tryAgain')}
            </button>
          ) : (
            <Transport />
          )}
          <button
            className="icon-btn hidden justify-self-end sm:inline-flex"
            onClick={() => setOptions(true)}
            aria-label={t('options')}
            aria-haspopup="dialog"
          >
            <Ellipsis size={22} />
          </button>
        </div>
      </div>
      {options && <PlayerOptions onClose={() => setOptions(false)} />}
    </section>
  )
}
