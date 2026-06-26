import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Play, Pause, SkipBack, SkipForward, AudioLines, Type } from 'lucide-react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { getSurah } from '@/data/surahs'
import { useReciters } from '@/hooks/useReciters'
import { useQuranData } from '@/hooks/useQuranData'
import { usePlayerStore } from '@/store/playerStore'
import { useSettingsStore, type TextView } from '@/store/settingsStore'
import { playSurahWithReciter } from '@/lib/playback'
import { everyayahFolderForReciter } from '@/lib/api/everyayah'
import { GeometricAvatar } from '@/components/quran/GeometricAvatar'
import { SurahArtwork } from '@/components/quran/SurahArtwork'
import { BismillahHeader } from '@/components/quran/BismillahHeader'
import { AyahBlock } from '@/components/quran/AyahBlock'
import { WaveformVisualizer } from '@/components/player/WaveformVisualizer'
import { PlaybackRateButton } from '@/components/player/PlaybackRateButton'
import { RevelationBadge } from '@/components/ui/RevelationBadge'
import { DownloadButton } from '@/components/ui/DownloadButton'
import { ShareButton } from '@/components/ui/ShareButton'
import { AyahSkeleton } from '@/components/ui/Skeleton'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { toArabicIndic } from '@/lib/arabic'
import { cn } from '@/lib/cn'
import type { Reciter } from '@/types'

const TEXT_VIEWS: { value: TextView; label: string }[] = [
  { value: 'arabic', label: 'Arabic' },
  { value: 'both', label: 'Both' },
  { value: 'translation', label: 'Translation' },
]

export default function SurahPlayer() {
  const params = useParams()
  const surahNumber = Number(params.number)
  const surah = getSurah(surahNumber)
  const { reciters } = useReciters()
  const { text, loading, error, retry } = useQuranData(surah ? surahNumber : null)

  // player state
  const curSurah = usePlayerStore((s) => s.currentSurah)
  const curReciter = usePlayerStore((s) => s.currentReciter)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playbackMode = usePlayerStore((s) => s.playbackMode)
  const currentAyah = usePlayerStore((s) => s.currentAyah)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const next = usePlayerStore((s) => s.next)
  const prev = usePlayerStore((s) => s.prev)
  const setPlaybackMode = usePlayerStore((s) => s.setPlaybackMode)
  const goToAyah = usePlayerStore((s) => s.goToAyah)

  // settings
  const textView = useSettingsStore((s) => s.textView)
  const setTextView = useSettingsStore((s) => s.setTextView)
  const fontScale = useSettingsStore((s) => s.arabicFontScale)
  const setFontScale = useSettingsStore((s) => s.setArabicFontScale)
  const tajweed = useSettingsStore((s) => s.tajweed)

  // reciter selection for this page
  const [selectedReciter, setSelectedReciter] = useState<Reciter | null>(null)
  useEffect(() => {
    if (selectedReciter || reciters.length === 0 || !surah) return
    // 1) explicit :reciter param, 2) currently-playing reciter, 3) first available
    const byParam = params.reciter ? reciters.find((r) => r.id === Number(params.reciter)) : null
    const playing = curReciter && curSurah?.number === surahNumber ? curReciter : null
    setSelectedReciter(byParam ?? playing ?? reciters[0] ?? null)
  }, [reciters, surah, params.reciter, curReciter, curSurah, surahNumber, selectedReciter])

  const isCurrent = curSurah?.number === surahNumber && curReciter?.id === selectedReciter?.id
  const verseAvailable = selectedReciter ? !!everyayahFolderForReciter(selectedReciter.name) : false

  // active ayah: synced in verse mode, otherwise a local reading selection
  const [localAyah, setLocalAyah] = useState(1)
  const activeAyah = isCurrent && playbackMode === 'ayah' ? currentAyah : localAyah

  const handlePlay = () => {
    if (isCurrent) {
      togglePlay()
    } else if (selectedReciter) {
      playSurahWithReciter(surah!, selectedReciter)
    }
  }

  const onAyahClick = (n: number) => {
    setLocalAyah(n)
    if (isCurrent && playbackMode === 'ayah') goToAyah(n)
  }

  // ── virtualized ayah list ──
  const scrollRef = useRef<HTMLDivElement>(null)
  const ayahs = text?.ayahs ?? []
  const rowVirtualizer = useVirtualizer({
    count: ayahs.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => (textView === 'both' ? 180 : 120),
    overscan: 6,
  })

  // re-measure when display options change
  useEffect(() => {
    rowVirtualizer.measure()
  }, [textView, fontScale, tajweed, rowVirtualizer])

  // auto-scroll active ayah into view in verse mode
  useEffect(() => {
    if (isCurrent && playbackMode === 'ayah' && ayahs.length > 0) {
      rowVirtualizer.scrollToIndex(Math.max(0, activeAyah - 1), { align: 'center', behavior: 'smooth' })
    }
  }, [activeAyah, isCurrent, playbackMode, ayahs.length, rowVirtualizer])

  if (!surah) {
    return <p className="px-8 py-24 text-center text-text-muted">Surah not found.</p>
  }

  const moshaf = selectedReciter ? defaultMoshaf(selectedReciter) : undefined

  return (
    <div className="lg:grid lg:grid-cols-[45%_55%]">
      {/* ── LEFT: player panel ── */}
      <div className="bg-gradient-surah px-5 py-8 sm:px-8 lg:sticky lg:top-16 lg:self-start">
        <div className="flex flex-col items-center text-center">
          <SurahArtwork surahNumber={surah.number} size={148} />
          <h1 dir="rtl" className="mt-6 font-naskh text-4xl text-text-primary">
            {surah.nameArabic}
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            {surah.nameTransliteration} · {surah.nameEnglish}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span className="font-naskh text-sm text-gold">
              سورة {toArabicIndic(surah.number)}
            </span>
            <RevelationBadge type={surah.revelationType} />
          </div>

          {/* reciter */}
          {selectedReciter && (
            <div className="mt-6 flex items-center gap-3">
              <Link to={`/reciter/${selectedReciter.id}`}>
                <GeometricAvatar seed={selectedReciter.name} size={40} showInitials={false} />
              </Link>
              <select
                value={selectedReciter.id}
                onChange={(e) =>
                  setSelectedReciter(reciters.find((r) => r.id === Number(e.target.value)) ?? null)
                }
                className="max-w-[220px] rounded-pill border border-border-default bg-bg-surface/70 px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
                aria-label="Choose reciter"
              >
                {reciters.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <WaveformVisualizer isPlaying={isCurrent && isPlaying} bars={24} className="mt-8 w-full max-w-sm" />

          {/* controls */}
          <div className="mt-6 flex items-center gap-5">
            <button onClick={prev} aria-label="Previous surah" className="text-text-secondary hover:text-text-primary" disabled={!isCurrent}>
              <SkipBack size={22} fill="currentColor" />
            </button>
            <button
              onClick={handlePlay}
              aria-label={isCurrent && isPlaying ? 'Pause' : 'Play'}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-bg-base transition-transform hover:scale-105 hover:bg-primary-dim"
            >
              {isCurrent && isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} className="ml-1" fill="currentColor" />}
            </button>
            <button onClick={next} aria-label="Next surah" className="text-text-secondary hover:text-text-primary" disabled={!isCurrent}>
              <SkipForward size={22} fill="currentColor" />
            </button>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <PlaybackRateButton />
            {verseAvailable && (
              <button
                onClick={() => setPlaybackMode(playbackMode === 'ayah' ? 'surah' : 'ayah')}
                disabled={!isCurrent}
                className={cn(
                  'flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40',
                  isCurrent && playbackMode === 'ayah'
                    ? 'border-primary text-primary'
                    : 'border-border-default text-text-secondary hover:text-text-primary',
                )}
                title={isCurrent ? 'Toggle verse-by-verse' : 'Play this surah first'}
              >
                <AudioLines size={15} /> Verse mode
              </button>
            )}
            {selectedReciter && moshaf && <DownloadButton surah={surah} reciter={selectedReciter} moshaf={moshaf} />}
            {selectedReciter && <ShareButton surah={surah} reciter={selectedReciter} />}
          </div>
        </div>
      </div>

      {/* ── RIGHT: text panel ── */}
      <div className="flex min-h-0 flex-col">
        {/* sticky header */}
        <div className="sticky top-16 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-base/80 px-5 py-3 backdrop-blur-xl">
          <div className="flex gap-1 rounded-pill border border-border-subtle bg-bg-surface p-1">
            {TEXT_VIEWS.map((v) => (
              <button
                key={v.value}
                onClick={() => setTextView(v.value)}
                className={cn(
                  'rounded-pill px-3 py-1.5 text-xs font-medium transition-colors',
                  textView === v.value ? 'bg-primary text-bg-base' : 'text-text-secondary hover:text-text-primary',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <Type size={15} className="text-text-muted" />
            <input
              type="range"
              min={0.8}
              max={1.8}
              step={0.1}
              value={fontScale}
              onChange={(e) => setFontScale(Number(e.target.value))}
              className="w-28 accent-primary"
              aria-label="Arabic font size"
            />
          </div>
        </div>

        {/* ayah list */}
        <div ref={scrollRef} className="scrollbar-custom h-[calc(100dvh-13rem)] overflow-y-auto px-3 lg:h-[calc(100dvh-9rem)]">
          <BismillahHeader surahNumber={surah.number} />

          {loading && (
            <div className="divide-y divide-border-subtle">
              {Array.from({ length: 6 }).map((_, i) => (
                <AyahSkeleton key={i} />
              ))}
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-text-secondary">Couldn't load the text for this surah.</p>
              <button onClick={retry} className="rounded-pill bg-primary px-5 py-2 text-sm font-semibold text-bg-base">
                Try again
              </button>
            </div>
          )}

          {!loading && !error && ayahs.length > 0 && (
            <div style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
              {rowVirtualizer.getVirtualItems().map((vi) => {
                const ayah = ayahs[vi.index]
                return (
                  <div
                    key={vi.key}
                    data-index={vi.index}
                    ref={rowVirtualizer.measureElement}
                    style={{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${vi.start}px)` }}
                  >
                    <AyahBlock
                      ayah={ayah}
                      textView={textView}
                      fontScale={fontScale}
                      tajweed={tajweed}
                      isActive={activeAyah === ayah.numberInSurah}
                      onClick={() => onAyahClick(ayah.numberInSurah)}
                    />
                  </div>
                )
              })}
            </div>
          )}

          <div className="h-8" />
        </div>
      </div>
    </div>
  )
}
