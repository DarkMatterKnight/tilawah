import { Share2 } from 'lucide-react'
import type { Surah, Reciter } from '@/types'
import { toast } from '@/store/toastStore'
import { tr } from '@/i18n'
import { cn } from '@/lib/cn'

interface ShareButtonProps {
  surah: Surah
  reciter?: Reciter | null
  size?: number
  className?: string
}

/** Copies a deep link to the current surah (+ reciter) to the clipboard. */
export function ShareButton({ surah, reciter, size = 18, className }: ShareButtonProps) {
  const handle = async () => {
    const base = `${window.location.origin}/surah/${surah.number}`
    const url = reciter ? `${base}/${reciter.id}` : base
    try {
      if (navigator.share) {
        await navigator.share({ title: `Surah ${surah.nameTransliteration} — Tilawah`, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success(tr('toast.linkCopied'))
      }
    } catch {
      // user cancelled share or clipboard blocked — last-ditch copy attempt
      try {
        await navigator.clipboard.writeText(url)
        toast.success(tr('toast.linkCopied'))
      } catch {
        toast.error(tr('toast.copyFailed'))
      }
    }
  }

  return (
    <button
      onClick={handle}
      aria-label="Share"
      className={cn('text-text-secondary transition-colors hover:text-text-primary', className)}
    >
      <Share2 size={size} />
    </button>
  )
}
