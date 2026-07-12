import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Play, Pause, SkipBack, SkipForward, AudioLines, Type } from 'lucide-react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { getSurah } from '@/data/surahs'
import { useReciters } from '@/hooks/useReciters'
import { useQuranData } from '@/hooks/useQuranData'
import { useScrollElement } from '@/app/scrollContext'
import { usePlayerStore } from '@/store/playerStore'
import { useSettingsStore, type TextView } from '@/store/settingsStore'
import { playSurahWithReciter } from '@/lib/playback'
import { everyayahFolderForReciter } from '@/lib/api/everyayah'
import { ReciterAvatar } from '@/components/quran/ReciterAvatar'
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
import { reciterDisplayName, surahSubtitle } from '@/lib/displayName'
import { toArabicIndic } from '@/lib/arabic'
import { useSeo } from '@/lib/seo'
import { useT, type TranslationKey } from '@/i18n'
import { cn } from '@/lib/cn'
import type { Reciter } from '@/types'

const TEXT_VIEWS: { value: TextView; labelKey: TranslationKey }[] = [
  { value: 'arabic', labelKey: 'player.arabic' },
  { value: 'both', labelKey: 'player.both' },
  { value: 'translation', labelKey: 'player.translation' },
]

export default function SurahPlayer() {
  const params = useParams()
  const surahNumber = Number(params.number)
  const surah = getSurah(surahNumber)
  const { reciters } = useReciters()
  const { text, loading, error, retry } = useQuranData(surah ? surahNumber : null)
  const scrollEl = useScrollElement()

  // player state
  const curSurah = usePlayerStore((s) => s.currentSurah)
  const curReciter = usePlayerStore((s) => s.currentReciter)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const playbackMode = usePlayerStore((s) => s.playbackMode)
  const currentAyah = usePlayerStore((s) => s.currentAyah)
  const ayahTimings = usePlayerStore((s) => s.ayahTimings)
  const togglePlay = usePlayerStore((s) => s.togglePlay)
  const next = usePlayerStore((s) => s.next)
  const prev = usePlayerStore((s) => s.prev)
  const setPlaybackMode = usePlayerStore((s) => s.setPlaybackMode)
  const goToAyah = usePlayerStore((s) => s.goToAyah)

  // settings
  const textView = useSettingsStore((s) => s.textView)
  const setTextView = useSettingsStore((s) => s.setTextView)
  const lang = useSettingsStore((s) => s.language)
  const fontScale = useSettingsStore((s) => s.arabicFontScale)
  const setFontScale = useSettingsStore((s) => s.setArabicFontScale)
  const tajweed = useSettingsStore((s) => s.tajweed)
  const t = useT()

  useSeo({
    path: `/surah/${surahNumber}`,
    title: surah ? `Surah ${surah.nameTransliteration} (${surah.nameArabic})` : undefined,
    description: surah
      ? `Listen to Surah ${surah.nameTransliteration}, ${surah.nameEnglish}, ${surah.ayahCount} verses. Recited Quran with synchronized Arabic text and English translation.`
      : undefined,
    jsonLd: surah
      ? {
          '@context': 'https://schema.org',
          '@type': 'CreativeWork',
          name: `Surah ${surah.nameTransliteration}`,
          alternateName: surah.nameArabic,
          inLanguage: 'ar',
          about: 'The Holy Quran',
          position: surah.number,
          isPartOf: { '@type': 'Book', name: 'The Holy Quran' },
        }
      : undefined,
  })

  // reciter selection for this page
  const [selectedReciter, setSelectedReciter] = useState<Reciter | null>(null)
  useEffect(() => {
    if (selectedReciter || reciters.length === 0 || !surah) return
    const byParam = params.reciter ? reciters.find((r) => r.id === Number(params.reciter)) : null
    const playing = curReciter && curSurah?.number === surahNumber ? curReciter : null
    setSelectedReciter(byParam ?? playing ?? reciters[0] ?? null)
  }, [reciters, surah, params.reciter, curReciter, curSurah, surahNumber, selectedReciter])

  const isCurrent = curSurah?.number === surahNumber && curReciter?.id === selectedReciter?.id
  const verseAvailable = selectedReciter ? !!everyayahFolderForReciter(selectedReciter.name) : false

  const [localAyah, setLocalAyah] = useState(1)
  // Highlight follows the audio when in verse mode OR when exact timing data exists.
  const synced = isCurrent && (playbackMode === 'ayah' || !!ayahTimings)
  // No exact source anywhere for this recitation — falls back to the live,
  // approximate silence-gate tracker (see lib/verseSync + useAudio).
  const approxSynced = isCurrent && !synced && playbackMode === 'surah' && ayahTimings === null
  const activeAyah = synced || approxSynced ? currentAyah : localAyah

  const handlePlay = () => {
    if (isCurrent) togglePlay()
    else if (selectedReciter) playSurahWithReciter(surah!, selectedReciter)
  }

  const onAyahClick = (n: number) => {
    setLocalAyah(n)
    // Approx-sync has no timing to seek to — jumping the shared currentAyah
    // here would just desync the live tracker's forward count from reality.
    if (isCurrent && !approxSynced) goToAyah(n) // seeks (timed surah mode) or loads the ayah (verse mode)
  }

  // ── virtualized ayah list, scrolling against the app's main element ──
  const listRef = useRef<HTMLDivElement>(null)
  const [scrollMargin, setScrollMargin] = useState(0)
  const ayahs = text?.ayahs ?? []

  const rowVirtualizer = useVirtualizer({
    count: ayahs.length,
    getScrollElement: () => scrollEl,
    estimateSize: () => (textView === 'both' ? 200 : 130),
    overscan: 6,
    scrollMargin,
  })

  // measure the list's offset within the scroller (re-run on layout changes)
  useLayoutEffect(() => {
    const measure = () => {
      if (listRef.current && scrollEl) {
        const top =
          listRef.current.getBoundingClientRect().top -
          scrollEl.getBoundingClientRect().top +
          scrollEl.scrollTop
        setScrollMargin(top)
      }
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [scrollEl, ayahs.length, textView, surahNumber, selectedReciter])

  useEffect(() => {
    rowVirtualizer.measure()
  }, [textView, fontScale, tajweed, rowVirtualizer])

  // auto-scroll the active ayah into view whenever playback drives the highlight
  useEffect(() => {
    if ((synced || approxSynced) && ayahs.length > 0) {
      rowVirtualizer.scrollToIndex(Math.max(0, activeAyah - 1), { align: 'center', behavior: 'smooth' })
    }
  }, [activeAyah, synced, approxSynced, ayahs.length, rowVirtualizer])

  if (!surah) {
    return <p className="px-8 py-24 text-center text-text-muted">{t('player.surahNotFound')}</p>
  }

  const moshaf = selectedReciter ? defaultMoshaf(selectedReciter) : undefined
  const playing = isCurrent && isPlaying

  const reciterPicker = selectedReciter && (
    <div className="flex items-center gap-2">
      <Link to={`/reciter/${selectedReciter.id}`} className="shrink-0">
        <ReciterAvatar name={selectedReciter.name} size={36} />
      </Link>
      <select
        value={selectedReciter.id}
        onChange={(e) => setSelectedReciter(reciters.find((r) => r.id === Number(e.target.value)) ?? null)}
        className="max-w-[200px] rounded-pill border border-border-default bg-bg-surface/70 px-3 py-2 text-sm text-text-primary focus:border-primary focus:outline-none"
        aria-label={t('player.chooseReciter')}
      >
        {reciters.map((r) => (
          <option key={r.id} value={r.id}>
            {reciterDisplayName(r, lang)}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <div className="lg:grid lg:grid-cols-[45%_55%]">
      {/* ── LEFT: player panel (compact on mobile, full on desktop) ── */}
      <div className="bg-gradient-surah px-5 pb-5 pt-5 sm:px-8 lg:sticky lg:top-0 lg:self-start lg:py-8">
        {/* mobile: horizontal compact header */}
        <div className="flex items-center gap-4 lg:hidden">
          <SurahArtwork surahNumber={surah.number} size={72} />
          <div className="min-w-0 flex-1">
            <h1 dir="rtl" className="truncate font-naskh text-2xl text-text-primary">
              {surah.nameArabic}
            </h1>
            <p className="truncate text-xs text-text-secondary">
              {surahSubtitle(surah, lang)}
            </p>
            <div className="mt-1.5">
              <RevelationBadge type={surah.revelationType} />
            </div>
          </div>
          <button
            onClick={handlePlay}
            aria-label={playing ? 'Pause' : 'Play'}
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-on-accent shadow-glow-green active:scale-95"
          >
            {playing ? <Pause size={24} fill="currentColor" /> : <Play size={24} className="ml-0.5" fill="currentColor" />}
          </button>
        </div>

        {/* mobile: reciter + tools row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 lg:hidden">
          {reciterPicker}
          <div className="flex items-center gap-3">
            <PlaybackRateButton />
            {verseAvailable && (
              <button
                onClick={() => setPlaybackMode(playbackMode === 'ayah' ? 'surah' : 'ayah')}
                disabled={!isCurrent}
                className={cn(
                  'flex items-center gap-1.5 rounded-pill border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40',
                  isCurrent && playbackMode === 'ayah' ? 'border-primary text-primary' : 'border-border-default text-text-secondary',
                )}
              >
                <AudioLines size={15} /> {t('player.verse')}
              </button>
            )}
            {selectedReciter && moshaf && <DownloadButton surah={surah} reciter={selectedReciter} moshaf={moshaf} size={17} />}
            {selectedReciter && <ShareButton surah={surah} reciter={selectedReciter} size={17} />}
          </div>
        </div>

        {/* desktop: centered full panel */}
        <div className="hidden flex-col items-center text-center lg:flex">
          <SurahArtwork surahNumber={surah.number} size={148} />
          <h1 dir="rtl" className="mt-6 font-naskh text-4xl text-text-primary">
            {surah.nameArabic}
          </h1>
          <p className="mt-2 text-sm text-text-secondary">
            {surahSubtitle(surah, lang)}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <span className="font-naskh text-sm text-gold">سورة {toArabicIndic(surah.number)}</span>
            <RevelationBadge type={surah.revelationType} />
          </div>

          {selectedReciter && <div className="mt-6">{reciterPicker}</div>}

          <WaveformVisualizer isPlaying={playing} bars={24} className="mt-8 w-full max-w-sm" />

          <div className="mt-6 flex items-center gap-5">
            <button onClick={prev} aria-label="Previous surah" className="text-text-secondary hover:text-text-primary" disabled={!isCurrent}>
              <SkipBack size={22} fill="currentColor" />
            </button>
            <button
              onClick={handlePlay}
              aria-label={playing ? 'Pause' : 'Play'}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-on-accent transition-transform hover:scale-105 hover:bg-primary-dim"
            >
              {playing ? <Pause size={28} fill="currentColor" /> : <Play size={28} className="ml-1" fill="currentColor" />}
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
                  isCurrent && playbackMode === 'ayah' ? 'border-primary text-primary' : 'border-border-default text-text-secondary hover:text-text-primary',
                )}
                title={isCurrent ? 'Toggle verse-by-verse' : 'Play this surah first'}
              >
                <AudioLines size={15} /> {t('player.verseMode')}
              </button>
            )}
            {selectedReciter && moshaf && <DownloadButton surah={surah} reciter={selectedReciter} moshaf={moshaf} />}
            {selectedReciter && <ShareButton surah={surah} reciter={selectedReciter} />}
          </div>
        </div>
      </div>

      {/* ── RIGHT: text panel (flows in the page; sticky controls) ── */}
      <div>
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-y border-border-subtle bg-bg-base/85 px-4 py-2.5 backdrop-blur-xl">
          <div className="flex gap-1 rounded-pill border border-border-subtle bg-bg-surface p-1">
            {TEXT_VIEWS.map((v) => (
              <button
                key={v.value}
                onClick={() => setTextView(v.value)}
                className={cn(
                  'rounded-pill px-3 py-1.5 text-xs font-medium transition-colors',
                  textView === v.value ? 'bg-primary text-on-accent' : 'text-text-secondary hover:text-text-primary',
                )}
              >
                {t(v.labelKey)}
              </button>
            ))}
          </div>
          {synced && (
            <span className="flex items-center gap-1.5 rounded-pill bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              {t('player.synced')}
            </span>
          )}
          {approxSynced && (
            <span
              className="flex items-center gap-1.5 rounded-pill bg-text-muted/10 px-2.5 py-1 text-[11px] font-semibold text-text-secondary"
              title={t('player.approxSyncedHint')}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-text-muted" />
              {t('player.approxSynced')}
            </span>
          )}
          <div className="flex items-center gap-2">
            <Type size={15} className="text-text-muted" />
            <input
              type="range"
              min={0.8}
              max={1.8}
              step={0.1}
              value={fontScale}
              onChange={(e) => setFontScale(Number(e.target.value))}
              className="w-24 accent-primary sm:w-28"
              aria-label="Arabic font size"
            />
          </div>
        </div>

        <div className="px-3">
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
              <p className="text-sm text-text-secondary">{t('player.textError')}</p>
              <button onClick={retry} className="rounded-pill bg-primary px-5 py-2 text-sm font-semibold text-on-accent">
                {t('common.tryAgain')}
              </button>
            </div>
          )}

          {!loading && !error && ayahs.length > 0 && (
            <div ref={listRef} style={{ height: rowVirtualizer.getTotalSize(), position: 'relative', width: '100%' }}>
              {rowVirtualizer.getVirtualItems().map((vi) => {
                const ayah = ayahs[vi.index]
                return (
                  <div
                    key={vi.key}
                    data-index={vi.index}
                    ref={rowVirtualizer.measureElement}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${vi.start - scrollMargin}px)`,
                    }}
                  >
                    <AyahBlock
                      surah={surah}
                      ayah={ayah}
                      reciterName={selectedReciter?.name}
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
        </div>
      </div>
    </div>
  )
}
