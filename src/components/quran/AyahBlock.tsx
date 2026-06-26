import { memo } from 'react'
import type { Ayah } from '@/types'
import type { TextView } from '@/store/settingsStore'
import { toArabicIndic } from '@/lib/arabic'
import { tajweedSegments, TAJWEED_COLOR } from '@/lib/tajweed'
import { cn } from '@/lib/cn'

interface AyahBlockProps {
  ayah: Ayah
  textView: TextView
  fontScale: number
  tajweed: boolean
  isActive: boolean
  onClick?: () => void
}

function ArabicText({ text, tajweed }: { text: string; tajweed: boolean }) {
  if (!tajweed) return <>{text}</>
  return (
    <>
      {tajweedSegments(text).map((seg, i) => (
        <span key={i} style={{ color: TAJWEED_COLOR[seg.cls] }}>
          {seg.text}
        </span>
      ))}
    </>
  )
}

function AyahBlockImpl({ ayah, textView, fontScale, tajweed, isActive, onClick }: AyahBlockProps) {
  const showArabic = textView !== 'translation'
  const showTranslation = textView !== 'arabic'

  return (
    <div
      onClick={onClick}
      className={cn(
        'group rounded-card border-l-2 px-4 py-5 transition-colors',
        onClick && 'cursor-pointer',
        isActive
          ? 'border-l-gold bg-bg-elevated/70'
          : 'border-l-transparent hover:bg-bg-surface/60',
      )}
    >
      {showArabic && (
        <div dir="rtl" className="flex items-start gap-3">
          <span
            className={cn(
              'mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-naskh',
              isActive
                ? 'border-gold text-gold shadow-glow-gold'
                : 'border-gold-muted text-gold-muted',
            )}
            aria-label={`Ayah ${ayah.numberInSurah}`}
          >
            {toArabicIndic(ayah.numberInSurah)}
          </span>
          <p
            className="grow text-right font-arabic leading-loose text-text-arabic"
            style={{ fontSize: `${1.4 * fontScale}rem`, lineHeight: 2.3 }}
          >
            <ArabicText text={ayah.text} tajweed={tajweed} />
          </p>
        </div>
      )}
      {showTranslation && ayah.translation && (
        <p
          className={cn(
            'mt-3 font-sans text-sm leading-relaxed text-text-secondary',
            showArabic && 'pl-11',
          )}
        >
          <span className="mr-1.5 text-xs font-semibold text-text-muted">
            {ayah.numberInSurah}.
          </span>
          {ayah.translation}
        </p>
      )}
    </div>
  )
}

export const AyahBlock = memo(AyahBlockImpl)
