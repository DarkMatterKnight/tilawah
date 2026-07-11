import { memo } from 'react'
import type { Ayah, Surah } from '@/types'
import type { TextView } from '@/store/settingsStore'
import { toArabicIndic } from '@/lib/arabic'
import { tajweedSegments, TAJWEED_COLOR } from '@/lib/tajweed'
import { ShareAyahButton } from '@/components/ui/ShareAyahButton'
import { cn } from '@/lib/cn'

interface AyahBlockProps {
  surah: Surah
  ayah: Ayah
  reciterName?: string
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

function AyahBlockImpl({ surah, ayah, reciterName, textView, fontScale, tajweed, isActive, onClick }: AyahBlockProps) {
  const showArabic = textView !== 'translation'
  const showTranslation = textView !== 'arabic'

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative rounded-card border-s-[3px] px-4 py-5 transition-all duration-300',
        onClick && 'cursor-pointer',
        isActive
          ? 'border-s-gold bg-gradient-to-r from-gold/[0.10] via-gold/[0.03] to-transparent shadow-[inset_0_0_0_1px_rgb(var(--c-gold)/0.12)] rtl:bg-gradient-to-l'
          : 'border-s-transparent hover:bg-bg-surface/60',
      )}
    >
      <ShareAyahButton
        surah={surah}
        ayah={ayah}
        reciterName={reciterName}
        className="absolute end-2 top-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
      />
      {showArabic && (
        <div dir="rtl" className="flex items-start gap-3">
          <span
            className={cn(
              'mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-naskh transition-all',
              isActive
                ? 'scale-110 border-gold bg-gold/10 text-gold shadow-glow-gold'
                : 'border-gold-muted text-gold-muted',
            )}
            aria-label={`Ayah ${ayah.numberInSurah}`}
          >
            {toArabicIndic(ayah.numberInSurah)}
          </span>
          <p
            className={cn(
              'grow text-right font-arabic leading-loose transition-colors',
              isActive ? 'text-text-primary' : 'text-text-arabic',
            )}
            style={{ fontSize: `${1.4 * fontScale}rem`, lineHeight: 2.4 }}
          >
            <ArabicText text={ayah.text} tajweed={tajweed} />
          </p>
        </div>
      )}
      {showTranslation && ayah.translation && (
        <p
          className={cn(
            'mt-3 font-sans text-sm leading-relaxed text-text-secondary',
            showArabic && 'ps-11',
          )}
        >
          <span className="me-1.5 text-xs font-semibold text-text-muted">{ayah.numberInSurah}.</span>
          {ayah.translation}
        </p>
      )}
    </div>
  )
}

export const AyahBlock = memo(AyahBlockImpl)
