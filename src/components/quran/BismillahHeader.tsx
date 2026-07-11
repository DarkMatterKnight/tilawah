import { BISMILLAH, isSpecialSurah } from '@/lib/arabic'

/**
 * Renders the Bismillah in gold, centered, above the ayah list — for every
 * surah except Al-Fatihah (1) and At-Tawbah (9), per Islamic tradition.
 */
export function BismillahHeader({ surahNumber }: { surahNumber: number }) {
  if (isSpecialSurah(surahNumber)) return null
  return (
    <div className="flex flex-col items-center gap-3 py-6" dir="rtl">
      <p className="text-center font-arabic text-arabic-xl text-gold" aria-label="Bismillah">
        {BISMILLAH}
      </p>
      <svg width="120" height="8" viewBox="0 0 120 8" aria-hidden="true" className="text-gold-muted opacity-70">
        <line x1="6" y1="4" x2="52" y2="4" stroke="currentColor" strokeWidth="1" />
        <path d="M60 1 L64 4 L60 7 L56 4 Z" fill="rgb(var(--c-gold))" />
        <line x1="68" y1="4" x2="114" y2="4" stroke="currentColor" strokeWidth="1" />
      </svg>
    </div>
  )
}
