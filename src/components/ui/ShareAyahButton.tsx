import { useState } from 'react'
import { Share2 } from 'lucide-react'
import type { Surah, Ayah } from '@/types'
import { renderAyahCard } from '@/lib/ayahImage'
import { triggerDownload } from '@/lib/download'
import { toast } from '@/store/toastStore'
import { useT, tr } from '@/i18n'
import { cn } from '@/lib/cn'

interface ShareAyahButtonProps {
  surah: Surah
  ayah: Ayah
  reciterName?: string
  size?: number
  className?: string
}

/** Renders the verse as a shareable PNG card, then hands it to the OS share sheet (or downloads it). */
export function ShareAyahButton({ surah, ayah, reciterName, size = 15, className }: ShareAyahButtonProps) {
  const [busy, setBusy] = useState(false)
  const t = useT()

  const handle = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (busy) return
    setBusy(true)
    try {
      const blob = await renderAyahCard(surah, ayah, reciterName)
      const filename = `tilawah-${surah.nameTransliteration.toLowerCase()}-${ayah.numberInSurah}.png`
      const file = new File([blob], filename, { type: 'image/png' })

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${surah.nameTransliteration} ${ayah.numberInSurah} — Tilawah` })
      } else {
        const blobUrl = URL.createObjectURL(blob)
        await triggerDownload(blobUrl, filename)
        URL.revokeObjectURL(blobUrl)
        toast.success(tr('share.download'))
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') toast.error(tr('share.shareFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      onClick={handle}
      disabled={busy}
      aria-label={t('share.ayahTitle')}
      title={t('share.ayahTitle')}
      className={cn('rounded p-1.5 text-text-muted transition-colors hover:text-text-primary disabled:opacity-50', className)}
    >
      <Share2 size={size} className={busy ? 'animate-pulse' : undefined} />
    </button>
  )
}
