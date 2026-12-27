import { Image, Link2 } from 'lucide-react'
import { useState } from 'react'
import { getSurah } from '@/data/surahs'
import { saveBlob } from '@/lib/download'
import { href, useLang } from '@/lib/router'
import { drawVerse } from '@/lib/verseImage'
import { Dialog, say } from './ui'

/** Opens the system share sheet, or copies the link where there isn't one. */
export async function shareLink(url: string, title: string, copied: string): Promise<void> {
  if (navigator.share) {
    await navigator.share({ url, title }).catch(() => {}) // closing the sheet is not an error
    return
  }
  await navigator.clipboard.writeText(url)
  say(copied)
}

export function ShareVerse({ surah, ayah, onClose }: { surah: number; ayah: number; onClose: () => void }) {
  const { lang, t } = useLang()
  const [busy, setBusy] = useState(false)
  const url = `${location.origin}${href(`/surah/${surah}`, lang)}?v=${ayah}`

  const copy = async () => {
    await navigator.clipboard.writeText(url)
    say(t('linkCopied'))
    onClose()
  }

  const image = async () => {
    setBusy(true)
    try {
      const blob = await drawVerse(surah, ayah, lang)
      const file = new File([blob], `quran-${surah}-${ayah}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {})
      else saveBlob(blob, file.name)
      onClose()
    } catch {
      say(t('imageFailed'))
    }
    setBusy(false)
  }

  const s = getSurah(surah)!
  return (
    <Dialog title={t('shareTitle', { n: ayah })} onClose={onClose}>
      <p className="mb-4 text-sm text-soft">{t('surahN', { name: lang === 'ar' ? s.nameArabic : s.nameTransliteration })}</p>
      <div className="grid gap-3">
        <button className="btn-quiet" onClick={() => void copy()}>
          <Link2 size={18} />
          {t('copyLink')}
        </button>
        <button className="btn-quiet" onClick={() => void image()} disabled={busy}>
          <Image size={18} />
          {t('shareImage')}
        </button>
      </div>
    </Dialog>
  )
}
