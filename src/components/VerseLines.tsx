import { useEffect, useState } from 'react'
import { num } from '@/lib/i18n'
import { getText, loadText } from '@/lib/quran'
import { useLang } from '@/lib/router'
import { usePlayer } from '@/player/engine'
import { useMemorise } from '@/state/memorise'
import { useSettings } from '@/state/settings'

/** A few verses in large letters, marked as they are recited. */
export function VerseLines({ surah, from, to }: { surah: number; from: number; to: number }) {
  const { lang } = useLang()
  const [text, setText] = useState(() => getText(surah))
  useEffect(() => {
    loadText(surah).then(setText, () => {})
  }, [surah])
  return (
    <ol>
      {text?.ar.slice(from - 1, to).map((ar, i) => (
        <Line key={from + i} surah={surah} ayah={from + i} ar={ar} en={lang === 'en' ? text.en[from - 1 + i] : ''} />
      ))}
    </ol>
  )
}

function Line({ surah, ayah, ar, en }: { surah: number; ayah: number; ar: string; en: string }) {
  const { lang, t } = useLang()
  const reciting = usePlayer((s) => s.status !== 'idle' && s.surah === surah && s.ayah === ayah)
  const inPlan = usePlayer((s) => s.loop !== null && s.surah === surah && s.loop.from <= ayah && ayah <= s.loop.to)
  const covered = useMemorise((m) => m.hideText) && inPlan
  const [peek, setPeek] = useState(false)
  useEffect(() => setPeek(false), [covered])
  const hidden = covered && !peek
  const scale = useSettings((s) => s.arabicFontScale)
  return (
    <li className="verse -mx-3 rounded-md px-3 py-5" aria-current={reciting || undefined} data-ayah={ayah} onClick={() => covered && setPeek(!peek)}>
      {hidden && (
        <button
          className="veil"
          aria-label={t('showVerse', { n: ayah })}
          onClick={(e) => {
            e.stopPropagation()
            setPeek(true)
          }}
        />
      )}
      <div className={hidden ? 'veiled' : ''} aria-hidden={hidden || undefined}>
        <p lang="ar" dir="rtl" className="verse-ar font-quran leading-[2.15]" style={{ fontSize: `${2 * scale}rem` }}>
          {ar} <span className="text-[0.7em] text-soft">﴿{num(ayah, 'ar')}﴾</span>
        </p>
        {en && (
          <p lang="en" dir="ltr" className="mt-3 text-lg leading-relaxed">
            <span className="text-soft">{num(ayah, lang)}. </span>
            {en}
          </p>
        )}
      </div>
    </li>
  )
}
