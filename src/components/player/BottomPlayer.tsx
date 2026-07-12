import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Shuffle,
  Repeat,
  Repeat1,
  Maximize2,
  ChevronUp,
} from 'lucide-react'
import { motion } from 'framer-motion'
import { usePlayerStore } from '@/store/playerStore'
import { useSettingsStore } from '@/store/settingsStore'
import { reciterDisplayName } from '@/lib/displayName'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { Equalizer } from './Equalizer'
import { ProgressBar } from './ProgressBar'
import { VolumeSlider } from './VolumeSlider'
import { SleepTimerMenu } from './SleepTimerMenu'
import { PlaybackRateButton } from './PlaybackRateButton'
import { DownloadButton } from '@/components/ui/DownloadButton'
import { Coachmark } from '@/components/ui/Coachmark'
import { surahArtwork } from '@/lib/geometry'
import { formatTime } from '@/lib/arabic'
import { useCoachTip } from '@/hooks/useCoachTip'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

export function BottomPlayer() {
  const surah = usePlayerStore((s) => s.currentSurah)
  const reciter = usePlayerStore((s) => s.currentReciter)
  const moshaf = usePlayerStore((s) => s.currentMoshaf)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const shuffle = usePlayerStore((s) => s.shuffle)
  const repeatMode = usePlayerStore((s) => s.repeatMode)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const next = usePlayerStore((s) => s.next)
  const prev = usePlayerStore((s) => s.prev)
  const seek = usePlayerStore((s) => s.seek)
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle)
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat)
  const openFullscreen = usePlayerStore((s) => s.openFullscreen)
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  const expandTip = useCoachTip('expand')
  // Memoized so the seeded artwork calc doesn't rerun on every timeupdate tick.
  const art = useMemo(() => (surah ? surahArtwork(surah.number) : null), [surah?.number])

  if (!surah || !reciter || !art) return null

  const reciterName = reciterDisplayName(reciter, lang)
  const pct = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <>
      {/* ───────── Mobile: floating mini-player ───────── */}
      <motion.div
        layout
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.5, bottom: 0 }}
        onDragEnd={(_, info) => {
          if (info.offset.y < -40) openFullscreen()
        }}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        style={{ background: `linear-gradient(120deg, ${art.from}, ${art.to})` }}
        className="fixed inset-x-2 bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] z-40 overflow-hidden rounded-2xl border border-white/[0.06] shadow-player backdrop-blur-2xl lg:hidden"
      >
        <div className="flex items-center gap-3 px-2.5 py-2.5">
          {/* tap artwork/title to expand (explicit button — avoids drag/onClick conflict) */}
          <button onClick={openFullscreen} aria-label="Open full-screen player" className="flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-80">
            <SurahArtwork surahNumber={surah.number} size={44} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                {isPlaying && <Equalizer className="h-3 shrink-0" />}
                <p className="truncate text-sm font-medium text-text-primary">
                  <span className="font-naskh">{surah.nameArabic}</span>
                  <span className="text-text-secondary"> · {surah.nameTransliteration}</span>
                </p>
              </div>
              <p dir="auto" className="truncate text-xs text-text-secondary">{reciterName}</p>
            </div>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              prev()
            }}
            aria-label="Previous surah"
            className="p-1 text-text-secondary active:scale-90"
          >
            <SkipBack size={18} fill="currentColor" />
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              togglePlay()
            }}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-on-accent shadow-glow-green active:scale-95"
          >
            {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} className="ml-0.5" fill="currentColor" />}
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation()
              next()
            }}
            aria-label="Next surah"
            className="p-1 text-text-secondary active:scale-90"
          >
            <SkipForward size={18} fill="currentColor" />
          </button>
        </div>
        {/* progress sliver */}
        <div className="absolute inset-x-0 bottom-0 h-[3px] bg-black/30">
          <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      </motion.div>

      {/* Coachmark rendered outside the mini-player's overflow-hidden bounds */}
      <Coachmark
        show={expandTip.show}
        message={t('onboarding.expandTip')}
        onDismiss={expandTip.gotIt}
        onSkip={expandTip.skip}
        className="fixed inset-x-4 bottom-[calc(4rem+env(safe-area-inset-bottom)+5.5rem)] mx-auto lg:hidden"
      />

      {/* ───────── Desktop: full bar ───────── */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="fixed inset-x-0 bottom-0 left-60 z-40 hidden border-t border-border-subtle bg-bg-overlay/85 shadow-player backdrop-blur-2xl lg:block">
        <div className="absolute inset-x-0 -top-px">
          <ProgressBar variant="thin" />
        </div>

        <div className="grid h-20 grid-cols-3 items-center gap-3 px-4">
          {/* Left */}
          <button onClick={openFullscreen} className="group flex min-w-0 items-center gap-3 text-left" aria-label="Open full-screen player">
            <div className="relative shrink-0">
              <SurahArtwork surahNumber={surah.number} size={48} />
              <span className="absolute inset-0 hidden items-center justify-center rounded-card bg-black/40 group-hover:flex">
                <ChevronUp size={18} className="text-text-primary" />
              </span>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-text-primary">
                <span className="font-naskh">{surah.nameArabic}</span>
                <span className="text-text-secondary"> · {surah.nameTransliteration}</span>
              </p>
              <p dir="auto" className="truncate text-xs text-text-secondary">{reciterName}</p>
            </div>
          </button>

          {/* Center */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-4">
              <button onClick={toggleShuffle} aria-label="Shuffle" className={cn('transition-colors', shuffle ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}>
                <Shuffle size={16} />
              </button>
              <button onClick={() => seek(currentTime - 10)} aria-label="Rewind 10 seconds" className="text-text-secondary transition-colors hover:text-text-primary">
                <RotateCcw size={16} />
              </button>
              <button onClick={prev} aria-label="Previous surah" className="text-text-secondary transition-colors hover:text-text-primary">
                <SkipBack size={18} fill="currentColor" />
              </button>
              <button
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-on-accent transition-transform hover:scale-105 hover:bg-primary-dim"
              >
                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} className="ml-0.5" fill="currentColor" />}
              </button>
              <button onClick={next} aria-label="Next surah" className="text-text-secondary transition-colors hover:text-text-primary">
                <SkipForward size={18} fill="currentColor" />
              </button>
              <button onClick={() => seek(currentTime + 10)} aria-label="Forward 10 seconds" className="text-text-secondary transition-colors hover:text-text-primary">
                <RotateCw size={16} />
              </button>
              <button onClick={cycleRepeat} aria-label={`Repeat: ${repeatMode}`} className={cn('transition-colors', repeatMode !== 'none' ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}>
                {repeatMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px] tabular-nums text-text-muted">
              <span>{formatTime(currentTime)}</span>
              <span>/</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right */}
          <div className="flex items-center justify-end gap-3">
            <PlaybackRateButton />
            <SleepTimerMenu />
            {moshaf && <DownloadButton surah={surah} reciter={reciter} moshaf={moshaf} />}
            <VolumeSlider />
            <Link to={`/surah/${surah.number}`} aria-label="Open surah" className="text-text-secondary transition-colors hover:text-text-primary">
              <Maximize2 size={16} />
            </Link>
          </div>
        </div>
      </motion.div>
    </>
  )
}
