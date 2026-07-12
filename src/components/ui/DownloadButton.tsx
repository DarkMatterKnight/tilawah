import { Download } from 'lucide-react'
import type { Surah, Reciter, Moshaf } from '@/types'
import { surahAudioUrl, downloadFilename } from '@/lib/audioUrl'
import { triggerDownload } from '@/lib/download'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { getCuratedAudioUrl } from '@/lib/api/curatedRecitations'
import { toast } from '@/store/toastStore'
import { tr } from '@/i18n'
import { cn } from '@/lib/cn'

interface DownloadButtonProps {
  surah: Surah
  reciter: Reciter
  moshaf?: Moshaf
  size?: number
  className?: string
}

/** Triggers a direct MP3 download (blob fetch — no new tab). */
export function DownloadButton({ surah, reciter, moshaf, size = 18, className }: DownloadButtonProps) {
  const handle = async () => {
    if (reciter.curatedSlug) {
      const url = await getCuratedAudioUrl(reciter.curatedSlug, surah.number)
      if (!url) {
        toast.error(tr('toast.noDownload'))
        return
      }
      toast.info(tr('toast.downloading', { s: surah.nameTransliteration }))
      void triggerDownload(url, downloadFilename(reciter.name, surah.nameTransliteration))
      return
    }
    const m = moshaf ?? defaultMoshaf(reciter)
    if (!m) {
      toast.error(tr('toast.noDownload'))
      return
    }
    toast.info(tr('toast.downloading', { s: surah.nameTransliteration }))
    void triggerDownload(surahAudioUrl(m, surah.number), downloadFilename(reciter.name, surah.nameTransliteration))
  }

  return (
    <button
      onClick={handle}
      aria-label={tr('toast.downloading', { s: surah.nameTransliteration })}
      className={cn('text-text-secondary transition-colors hover:text-text-primary', className)}
    >
      <Download size={size} />
    </button>
  )
}
