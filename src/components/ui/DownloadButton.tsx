import { Download } from 'lucide-react'
import type { Surah, Reciter, Moshaf } from '@/types'
import { surahAudioUrl, downloadFilename } from '@/lib/audioUrl'
import { defaultMoshaf } from '@/lib/api/mp3quran'
import { toast } from '@/store/toastStore'
import { cn } from '@/lib/cn'

interface DownloadButtonProps {
  surah: Surah
  reciter: Reciter
  moshaf?: Moshaf
  size?: number
  className?: string
}

/** Triggers a direct MP3 download via a temporary anchor element. */
export function DownloadButton({ surah, reciter, moshaf, size = 18, className }: DownloadButtonProps) {
  const handle = () => {
    const m = moshaf ?? defaultMoshaf(reciter)
    if (!m) {
      toast.error('No downloadable source for this reciter.')
      return
    }
    const a = document.createElement('a')
    a.href = surahAudioUrl(m, surah.number)
    a.download = downloadFilename(reciter.name, surah.nameTransliteration)
    a.rel = 'noopener'
    a.target = '_blank'
    document.body.appendChild(a)
    a.click()
    a.remove()
    toast.info(`Downloading Surah ${surah.nameTransliteration}…`)
  }

  return (
    <button
      onClick={handle}
      aria-label={`Download Surah ${surah.nameTransliteration}`}
      className={cn('text-text-secondary transition-colors hover:text-text-primary', className)}
    >
      <Download size={size} />
    </button>
  )
}
