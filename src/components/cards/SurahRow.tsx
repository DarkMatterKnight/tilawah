import { Play, Heart, Download } from 'lucide-react'
import type { Surah, Reciter, Moshaf } from '@/types'
import { Equalizer } from '@/components/player/Equalizer'
import { RevelationBadge } from '@/components/ui/RevelationBadge'
import { Coachmark } from '@/components/ui/Coachmark'
import { usePlayerStore } from '@/store/playerStore'
import { useFavoritesStore } from '@/store/favoritesStore'
import { playSurahWithReciter } from '@/lib/playback'
import { surahAudioUrl, downloadFilename } from '@/lib/audioUrl'
import { triggerDownload } from '@/lib/download'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { getCuratedAudioUrl } from '@/lib/api/curatedRecitations'
import { toArabicIndic } from '@/lib/arabic'
import { surahSubtitle } from '@/lib/displayName'
import { useSettingsStore } from '@/store/settingsStore'
import { toast } from '@/store/toastStore'
import { useCoachTip } from '@/hooks/useCoachTip'
import { useT, tr } from '@/i18n'
import { cn } from '@/lib/cn'

interface SurahRowProps {
  surah: Surah
  reciter: Reciter
  index: number
  moshaf?: Moshaf
  /** Anchors the one-shot download coach-mark here — pass true for exactly one row on the page. */
  showDownloadTip?: boolean
}

/** Spotify-style track row for a reciter's surah list. */
export function SurahRow({ surah, reciter, index, moshaf, showDownloadTip }: SurahRowProps) {
  const currentSurah = usePlayerStore((s) => s.currentSurah)
  const currentReciter = usePlayerStore((s) => s.currentReciter)
  const isPlaying = usePlayerStore((s) => s.isPlaying)
  const isFav = useFavoritesStore((s) => s.surahNumbers.includes(surah.number))
  const toggleSurah = useFavoritesStore((s) => s.toggleSurah)
  const lang = useSettingsStore((s) => s.language)
  const t = useT()
  const downloadTip = useCoachTip('download')

  const isActive = currentSurah?.number === surah.number && currentReciter?.id === reciter.id

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (reciter.curatedSlug) {
      const url = await getCuratedAudioUrl(reciter.curatedSlug, surah.number)
      if (!url) return
      toast.info(tr('toast.downloading', { s: surah.nameTransliteration }))
      void triggerDownload(url, downloadFilename(reciter.name, surah.nameTransliteration))
      return
    }
    const m = moshaf ?? defaultMoshaf(reciter)
    if (!m) return
    toast.info(tr('toast.downloading', { s: surah.nameTransliteration }))
    void triggerDownload(surahAudioUrl(m, surah.number), downloadFilename(reciter.name, surah.nameTransliteration))
  }

  return (
    <div
      onClick={() => playSurahWithReciter(surah, reciter, moshaf)}
      className={cn(
        'group relative grid cursor-pointer grid-cols-[28px_1fr_auto] items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-bg-elevated sm:grid-cols-[28px_1fr_auto_auto]',
        isActive && 'bg-bg-elevated/60',
      )}
    >
      {/* index / play / equalizer */}
      <div className="flex h-7 w-7 items-center justify-center text-sm text-text-muted">
        {isActive ? (
          <Equalizer animate={isPlaying} />
        ) : (
          <>
            <span className="group-hover:hidden">{index + 1}</span>
            <Play size={15} className="hidden group-hover:block" fill="currentColor" />
          </>
        )}
      </div>

      {/* names */}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-naskh text-xs text-gold">{toArabicIndic(surah.number)}</span>
          <p
            className={cn(
              'truncate font-naskh text-base',
              isActive ? 'text-primary' : 'text-text-primary',
            )}
            dir="rtl"
          >
            {surah.nameArabic}
          </p>
        </div>
        <p className="truncate text-xs text-text-secondary">
          {surahSubtitle(surah, lang)}
        </p>
      </div>

      {/* ayah count + badge (desktop) */}
      <div className="hidden items-center gap-3 sm:flex">
        <RevelationBadge type={surah.revelationType} />
        <span className="w-16 text-end text-xs tabular-nums text-text-muted">
          {t('common.verses', { n: surah.ayahCount })}
        </span>
      </div>

      {/* actions — always visible on touch; hover-revealed only where hover exists */}
      <div className="flex items-center gap-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover:opacity-100">
        <button
          onClick={(e) => {
            e.stopPropagation()
            toggleSurah(surah.number)
          }}
          aria-label={isFav ? 'Remove bookmark' : 'Bookmark surah'}
          className={cn('rounded p-1.5 transition-colors hover:text-text-primary', isFav ? 'text-primary opacity-100' : 'text-text-muted')}
        >
          <Heart size={15} fill={isFav ? 'currentColor' : 'none'} />
        </button>
        <button
          onClick={handleDownload}
          aria-label="Download surah"
          className="rounded p-1.5 text-text-muted transition-colors hover:text-text-primary"
        >
          <Download size={15} />
        </button>
      </div>

      {showDownloadTip && (
        <Coachmark
          show={downloadTip.show}
          message={t('onboarding.downloadTip')}
          onDismiss={downloadTip.gotIt}
          onSkip={downloadTip.skip}
          className="absolute end-2 top-full z-50 mt-1"
        />
      )}
    </div>
  )
}
