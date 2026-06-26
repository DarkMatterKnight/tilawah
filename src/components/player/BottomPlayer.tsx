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
import { usePlayerStore } from '@/store/playerStore'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { ProgressBar } from './ProgressBar'
import { VolumeSlider } from './VolumeSlider'
import { SleepTimerMenu } from './SleepTimerMenu'
import { PlaybackRateButton } from './PlaybackRateButton'
import { DownloadButton } from '@/components/ui/DownloadButton'
import { formatTime } from '@/lib/arabic'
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

  if (!surah || !reciter) return null

  return (
    <div className="fixed inset-x-0 bottom-16 z-40 border-t border-border-subtle bg-bg-overlay/85 shadow-player backdrop-blur-2xl lg:bottom-0 lg:left-60">
      {/* progress bar pinned to the top edge */}
      <div className="absolute inset-x-0 -top-px">
        <ProgressBar variant="thin" />
      </div>

      <div className="grid h-[72px] grid-cols-[1fr_auto] items-center gap-3 px-3 sm:h-20 sm:px-4 lg:grid-cols-3">
        {/* Left: artwork + names */}
        <button
          onClick={openFullscreen}
          className="group flex min-w-0 items-center gap-3 text-left"
          aria-label="Open full-screen player"
        >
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
            <p className="truncate text-xs text-text-secondary">{reciter.name}</p>
          </div>
        </button>

        {/* Center: transport (desktop) */}
        <div className="hidden flex-col items-center gap-1 lg:flex">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleShuffle}
              aria-label="Shuffle"
              className={cn('transition-colors', shuffle ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}
            >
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
              className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-bg-base transition-transform hover:scale-105 hover:bg-primary-dim"
            >
              {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} className="ml-0.5" fill="currentColor" />}
            </button>
            <button onClick={next} aria-label="Next surah" className="text-text-secondary transition-colors hover:text-text-primary">
              <SkipForward size={18} fill="currentColor" />
            </button>
            <button onClick={() => seek(currentTime + 10)} aria-label="Forward 10 seconds" className="text-text-secondary transition-colors hover:text-text-primary">
              <RotateCw size={16} />
            </button>
            <button
              onClick={cycleRepeat}
              aria-label={`Repeat: ${repeatMode}`}
              className={cn('transition-colors', repeatMode !== 'none' ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}
            >
              {repeatMode === 'one' ? <Repeat1 size={16} /> : <Repeat size={16} />}
            </button>
          </div>
          <div className="flex items-center gap-2 text-[11px] tabular-nums text-text-muted">
            <span>{formatTime(currentTime)}</span>
            <span>/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: secondary controls */}
        <div className="flex items-center justify-end gap-3">
          {/* mobile play/pause */}
          <button
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-bg-base lg:hidden"
          >
            {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} className="ml-0.5" fill="currentColor" />}
          </button>
          <button onClick={next} aria-label="Next surah" className="text-text-secondary lg:hidden">
            <SkipForward size={18} fill="currentColor" />
          </button>

          <div className="hidden items-center gap-3 lg:flex">
            <PlaybackRateButton />
            <SleepTimerMenu />
            {moshaf && <DownloadButton surah={surah} reciter={reciter} moshaf={moshaf} />}
            <VolumeSlider />
            <button
              onClick={openFullscreen}
              aria-label="Expand player"
              className="text-text-secondary transition-colors hover:text-text-primary"
            >
              <Maximize2 size={16} />
            </button>
          </div>
          <Link
            to={`/surah/${surah.number}`}
            aria-label="Open surah"
            className="hidden text-text-secondary transition-colors hover:text-text-primary lg:block"
          />
        </div>
      </div>
    </div>
  )
}
