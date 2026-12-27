import { useEffect, useState } from 'react'
import { getSurah } from '@/data/surahs'
import { BASMALA, getText, hasBasmala, loadText } from '@/lib/quran'
import { useLang } from '@/lib/router'
import { usePlayer } from '@/player/engine'
import { useMemorise } from '@/state/memorise'
import { useSettings } from '@/state/settings'

/** Text of the surah that is playing, whichever page is open. */
function usePlayingText() {
  const surah = usePlayer((s) => s.surah)
  const [, loaded] = useState(0)
  useEffect(() => {
    if (surah) loadText(surah).then(() => loaded(surah), () => {})
  }, [surah])
  return getText(surah)
}

/** Long verses get smaller lettering so they stay readable at a glance. */
const size = (length: number, base: number) => base * (length < 70 ? 1 : length < 150 ? 0.82 : length < 320 ? 0.66 : 0.54)

export function CurrentVerse({ base, canPeek }: { base: number; canPeek?: boolean }) {
  const { lang, t } = useLang()
  const veiled = useMemorise((m) => m.hideText)
  const looping = usePlayer((s) => s.loop !== null)
  const [peek, setPeek] = useState(0)
  const text = usePlayingText()
  const surah = usePlayer((s) => s.surah)
  const ayah = usePlayer((s) => s.ayah)
  const timings = usePlayer((s) => s.timings)
  const view = useSettings((s) => s.textView) ?? (lang === 'ar' ? 'arabic' : 'both')
  if (!surah) return null

  const arabic = ayah > 0 ? text?.ar[ayah - 1] : timings === null ? undefined : hasBasmala(surah) ? BASMALA : undefined
  if (!arabic) {
    return (
      <p lang="ar" dir="rtl" className="text-center font-quran leading-[1.7]" style={{ fontSize: `${base * 1.7}rem` }}>
        {getSurah(surah)!.nameArabic}
      </p>
    )
  }
  const hidden = veiled && looping && ayah > 0 && peek !== ayah
  return (
    <div key={ayah} className="verse-in relative text-center" data-verse={ayah}>
      {hidden && canPeek && <button className="veil" aria-label={t('showVerse', { n: ayah })} onClick={() => setPeek(ayah)} />}
      <div className={hidden ? 'veiled' : ''} aria-hidden={hidden || undefined}>
      {view !== 'translation' && (
        <p lang="ar" dir="rtl" className="font-quran leading-[2.05] [text-wrap:balance]" style={{ fontSize: `${size(arabic.length, base)}rem` }}>
          {arabic}
        </p>
      )}
      {view !== 'arabic' && ayah > 0 && (
        <p lang="en" dir="ltr" className={`mx-auto max-w-[34rem] leading-relaxed ${view === 'both' ? 'mt-4 text-base' : 'text-xl'}`}>
          {text?.en[ayah - 1]}
        </p>
      )}
      </div>
    </div>
  )
}
