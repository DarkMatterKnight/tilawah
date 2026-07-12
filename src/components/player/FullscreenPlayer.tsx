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
  ChevronDown,
  AudioLines,
  BookOpen,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePlayerStore } from '@/store/playerStore'
import { useSettingsStore } from '@/store/settingsStore'
import { reciterDisplayName, surahSubtitle } from '@/lib/displayName'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { WaveformVisualizer } from './WaveformVisualizer'
import { ProgressBar } from './ProgressBar'
import { VolumeSlider } from './VolumeSlider'
import { SleepTimerMenu } from './SleepTimerMenu'
import { PlaybackRateButton } from './PlaybackRateButton'
import { DownloadButton } from '@/components/ui/DownloadButton'
import { ShareButton } from '@/components/ui/ShareButton'
import { RevelationBadge } from '@/components/ui/RevelationBadge'
import { formatTime } from '@/lib/arabic'
import { useT } from '@/i18n'
import { cn } from '@/lib/cn'

export function FullscreenPlayer() {
  const isOpen = usePlayerStore((s) => s.isFullscreen)
  const close = usePlayerStore((s) => s.closeFullscreen)
  const surah = usePlayerStore((s) => s.currentSurah)
  const reciter = usePlayerStore((s) => s.currentReciter)
  const moshaf = usePlayerStore((s) => s.currentMoshaf)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const currentTime = usePlayerStore((s) => s.currentTime)
  const duration = usePlayerStore((s) => s.duration)
  const shuffle = usePlayerStore((s) => s.shuffle)
  const repeatMode = usePlayerStore((s) => s.repeatMode)
  const playbackMode = usePlayerStore((s) => s.playbackMode)
  const everyayahFolder = usePlayerStore((s) => s.everyayahFolder)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const next = usePlayerStore((s) => s.next)
  const prev = usePlayerStore((s) => s.prev)
  const seek = usePlayerStore((s) => s.seek)
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle)
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat)
  const setPlaybackMode = usePlayerStore((s) => s.setPlaybackMode)
  const lang = useSettingsStore((s) => s.language)
  const t = useT()

  return (
    <AnimatePresence>
      {isOpen && surah && reciter && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.4 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 120) close()
          }}
          className="fixed inset-0 z-[80] overflow-hidden bg-bg-base"
        >
          {/* blurred artwork backdrop */}
          <div className="pointer-events-none absolute inset-0 opacity-20 blur-3xl">
            <SurahArtwork surahNumber={surah.number} size={1000} className="h-full w-full" rounded={false} showNumber={false} />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-bg-base/40 via-bg-base/70 to-bg-base" />

          <div className="relative flex h-full flex-col pt-[env(safe-area-inset-top)]">
            {/* swipe-down handle (mobile affordance) */}
            <div className="flex justify-center pt-2 lg:hidden">
              <span className="h-1.5 w-10 rounded-full bg-text-muted/40" />
            </div>
            {/* header */}
            <div className="flex items-center justify-between px-5 py-4">
              <button onClick={close} aria-label="Close player" className="text-text-secondary transition-colors hover:text-text-primary">
                <ChevronDown size={26} />
              </button>
              <p className="text-xs font-semibold uppercase tracking-widest text-text-muted">{t('player.nowPlaying')}</p>
              <div className="flex items-center gap-3">
                <Link
                  to={`/surah/${surah.number}`}
                  onClick={close}
                  aria-label={t('player.readVerses')}
                  className="text-text-secondary transition-colors hover:text-text-primary"
                >
                  <BookOpen size={20} />
                </Link>
                <ShareButton surah={surah} reciter={reciter} />
                {moshaf && <DownloadButton surah={surah} reciter={reciter} moshaf={moshaf} />}
              </div>
            </div>

            {/* artwork + rotating name */}
            <div className="flex flex-1 flex-col items-center justify-center gap-8 px-6">
              <div className="relative flex h-64 w-64 items-center justify-center">
                {/* slow-rotating khatam halo (decorative — Arabic can't shape on a path) */}
                <svg viewBox="0 0 240 240" className="absolute inset-0 h-full w-full animate-spin-slow" aria-hidden="true">
                  <circle cx="120" cy="120" r="114" fill="none" stroke="rgb(var(--c-gold) / 0.28)" strokeWidth="1" />
                  <circle cx="120" cy="120" r="106" fill="none" stroke="rgb(var(--c-gold) / 0.14)" strokeWidth="1" strokeDasharray="1 9" strokeLinecap="round" />
                  {Array.from({ length: 8 }).map((_, i) => {
                    const a = (i / 8) * Math.PI * 2 - Math.PI / 2
                    const x = 120 + 114 * Math.cos(a)
                    const y = 120 + 114 * Math.sin(a)
                    return <rect key={i} x={x - 3} y={y - 3} width="6" height="6" fill="rgb(var(--c-gold))" opacity="0.55" transform={`rotate(45 ${x} ${y})`} />
                  })}
                </svg>
                <SurahArtwork surahNumber={surah.number} size={200} />
              </div>

              <div className="text-center">
                <h2 dir="rtl" className="font-naskh text-3xl text-text-primary">
                  {surah.nameArabic}
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  {surahSubtitle(surah, lang)}
                </p>
                <Link
                  to={`/reciter/${reciter.id}`}
                  onClick={close}
                  dir="auto"
                  className="mt-2 inline-block text-sm text-primary transition-colors hover:text-primary-dim"
                >
                  {reciterDisplayName(reciter, lang)}
                </Link>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <RevelationBadge type={surah.revelationType} />
                </div>
              </div>

              <WaveformVisualizer isPlaying={isPlaying} bars={28} className="w-full max-w-md" />
            </div>

            {/* controls */}
            <div className="mx-auto w-full max-w-2xl px-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
              <ProgressBar variant="thick" />
              <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums text-text-muted">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>

              <div className="mt-4 flex items-center justify-center gap-6">
                <button
                  onClick={toggleShuffle}
                  aria-label="Shuffle"
                  className={cn('transition-colors', shuffle ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}
                >
                  <Shuffle size={20} />
                </button>
                <button onClick={prev} aria-label="Previous surah" className="text-text-primary">
                  <SkipBack size={26} fill="currentColor" />
                </button>
                <button
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-on-accent transition-transform hover:scale-105 hover:bg-primary-dim"
                >
                  {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} className="ml-1" fill="currentColor" />}
                </button>
                <button onClick={next} aria-label="Next surah" className="text-text-primary">
                  <SkipForward size={26} fill="currentColor" />
                </button>
                <button
                  onClick={cycleRepeat}
                  aria-label={`Repeat: ${repeatMode}`}
                  className={cn('transition-colors', repeatMode !== 'none' ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}
                >
                  {repeatMode === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
                </button>
              </div>

              <div className="mt-6 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <button onClick={() => seek(currentTime - 10)} aria-label="Rewind 10s" className="text-text-secondary hover:text-text-primary">
                    <RotateCcw size={18} />
                  </button>
                  <button onClick={() => seek(currentTime + 10)} aria-label="Forward 10s" className="text-text-secondary hover:text-text-primary">
                    <RotateCw size={18} />
                  </button>
                  <PlaybackRateButton />
                  {everyayahFolder && (
                    <button
                      onClick={() => setPlaybackMode(playbackMode === 'ayah' ? 'surah' : 'ayah')}
                      aria-label="Toggle verse-by-verse"
                      className={cn('flex items-center gap-1 text-xs transition-colors', playbackMode === 'ayah' ? 'text-primary' : 'text-text-secondary hover:text-text-primary')}
                    >
                      <AudioLines size={16} />
                      {t('player.verse')}
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <SleepTimerMenu />
                  <div className="hidden sm:block">
                    <VolumeSlider />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
