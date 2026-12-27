import { motion, useDragControls } from 'motion/react'
import { BookOpen, ChevronDown, Ellipsis, RotateCw } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getSurah } from '@/data/surahs'
import { clock } from '@/lib/i18n'
import { narrationLabel, useReciters } from '@/lib/reciters'
import { href, navigate, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { closeNowPlaying } from '@/state/view'
import { Cover } from './Cover'
import { CurrentVerse } from './CurrentVerse'
import { MemoriseStatus } from './Memorise'
import { NarrationPicker } from './NarrationPicker'
import { PlayerOptions } from './PlayerOptions'
import ChapterRail from './reactbits/ChapterRail'
import { surahName } from './rows'
import { Scrubber } from './Scrubber'
import { Transport } from './Transport'

/** Beyond this the pieces of the progress line are too thin to aim at. */
const MOST_PIECES = 30

export default function NowPlaying() {
  const { lang, t } = useLang()
  const status = usePlayer((s) => s.status)
  const failure = usePlayer((s) => s.failure)
  const n = usePlayer((s) => s.surah)
  const narrationId = usePlayer((s) => s.narrationId)
  const found = useReciters((s) => s.byNarration.get(narrationId))
  const [picking, setPicking] = useState(false)
  const [options, setOptions] = useState(false)
  const ref = useRef<HTMLDialogElement>(null)
  const drag = useDragControls()

  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = ''
      el.close()
    }
  }, [])

  const surah = getSurah(n)
  if (!surah || !found) return <dialog ref={ref} className="now-playing" />
  const name = t('surahN', { name: surahName(surah, lang) })

  return (
    <dialog
      ref={ref}
      className="now-playing"
      aria-label={t('player')}
      onCancel={(e) => {
        e.preventDefault()
        // Escape closes what is on top first.
        if (!picking && !options) void closeNowPlaying()
      }}
    >
      <motion.div
        className="h-full"
        drag="y"
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => (info.offset.y > 110 || info.velocity.y > 600) && void closeNowPlaying()}
      >
        <Cover surah={n} moving={3} className="h-full">
          <div className="mx-auto flex h-full max-w-3xl flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">
            <header className="flex touch-none items-center justify-between py-3" onPointerDown={(e) => drag.start(e)}>
              <button className="on-cover-icon -ms-2" onClick={() => void closeNowPlaying()} aria-label={t('close')}>
                <ChevronDown size={28} />
              </button>
              <button
                className="on-cover-quiet"
                onClick={() => void closeNowPlaying().then(() => navigate(href(`/surah/${n}`, lang)))}
              >
                <BookOpen size={18} />
                {t('readAlong')}
              </button>
            </header>

            <div className="flex min-h-0 flex-1 overflow-y-auto py-4">
              <div className="m-auto w-full" aria-live="off">
                <CurrentVerse base={2.6} canPeek />
              </div>
            </div>

            <footer className="pt-2">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-xl font-semibold">{name}</h2>
                  <button className="-my-1.5 block max-w-full truncate py-1.5 text-start underline underline-offset-4" onClick={() => setPicking(true)}>
                    <span className="sr-only">{t('changeReciter')}: </span>
                    {found.reciter.name[lang]}
                  </button>
                </div>
                <button className="on-cover-icon -me-2" onClick={() => setOptions(true)} aria-label={t('options')} aria-haspopup="dialog">
                  <Ellipsis size={26} />
                </button>
              </div>
              {status === 'failed' ? (
                <div role="alert" className="flex flex-col items-center gap-4 pb-6 text-center">
                  <p>{t(failure === 'offline' ? 'failedOffline' : 'failedSource')}</p>
                  <button className="on-cover" onClick={player.retry}>
                    <RotateCw size={18} />
                    {t('tryAgain')}
                  </button>
                </div>
              ) : (
                <>
                  <MemoriseStatus onCover />
                  <Progress />
                  <div className="mt-4">
                    <Transport large />
                  </div>
                </>
              )}
            </footer>
          </div>
        </Cover>
      </motion.div>
      {picking && <NarrationPicker surah={n} selected={narrationId} onChoose={(id) => player.switchNarration(id)} onClose={() => setPicking(false)} />}
      {options && <PlayerOptions onClose={() => setOptions(false)} />}
      <span className="sr-only">{narrationLabel(found.narration, lang)}</span>
    </dialog>
  )
}

/** One piece per verse where there is room for it. */
function Progress() {
  const { lang, t } = useLang()
  const timings = usePlayer((s) => s.timings)
  const position = usePlayer((s) => s.position)
  const duration = usePlayer((s) => s.duration)
  const chapters = useMemo(() => {
    if (!timings || timings.length > MOST_PIECES || timings.length < 2) return null
    return timings.map((start, i) => ({ title: t('verseN', { n: i + 1 }), start: i === 0 ? 0 : start }))
  }, [timings, t])
  if (!chapters || !duration) return <Scrubber times="below" />
  return (
    <div dir="ltr" className="tabular-nums">
      <ChapterRail
        chapters={chapters}
        duration={duration}
        value={position}
        onCommit={player.seek}
        accentColor="var(--cover-ink)"
        inkColor="var(--cover-ink)"
        surfaceColor="transparent"
        showTime={false}
        showPreview={false}
        step={5}
        ariaLabel={t('position')}
        valueText={(s) => `${clock(s, lang)} / ${clock(duration, lang)}`}
        className="!max-w-none !rounded-none !p-0 !shadow-none"
      />
      <div className="-mt-1 flex justify-between text-xs">
        <span>{clock(position, lang)}</span>
        <span>{clock(duration, lang)}</span>
      </div>
    </div>
  )
}
