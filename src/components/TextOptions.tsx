import { AArrowDown, AArrowUp } from 'lucide-react'
import { num } from '@/lib/i18n'
import { useLang } from '@/lib/router'
import { setSettings, TEXT_SCALES, useSettings, type TextView } from '@/state/settings'
import { Choices, Dialog, Field } from './ui'

/** Translation and text size, used on the surah page and in Settings. */
export function TextControls() {
  const { lang, t } = useLang()
  const view = useSettings((s) => s.textView) ?? (lang === 'ar' ? 'arabic' : 'both')
  const scale = useSettings((s) => s.arabicFontScale)
  const at = TEXT_SCALES.reduce((best, v, i) => (Math.abs(v - scale) < Math.abs(TEXT_SCALES[best] - scale) ? i : best), 0)
  const change = (by: number) => setSettings({ arabicFontScale: TEXT_SCALES[at + by] })
  return (
    <>
      <Choices<TextView>
        name="view"
        label={t('shown')}
        value={view}
        options={[
          { value: 'both', label: t('textBoth') },
          { value: 'arabic', label: t('textArabic') },
          { value: 'translation', label: t('textTranslation') },
        ]}
        onChange={(textView) => setSettings({ textView })}
      />
      <Field label={t('textSize')}>
        <div className="sm:flex sm:items-center sm:gap-8">
          <div className="flex items-center gap-2">
            <button className="icon-btn bg-raised" onClick={() => change(-1)} disabled={at === 0} aria-label={t('smaller')}>
              <AArrowDown size={22} />
            </button>
            <span className="min-w-14 text-center tabular-nums" aria-live="polite">
              {num(Math.round(TEXT_SCALES[at] * 100), lang)}
              {lang === 'ar' ? '٪' : '%'}
            </span>
            <button className="icon-btn bg-raised" onClick={() => change(1)} disabled={at === TEXT_SCALES.length - 1} aria-label={t('larger')}>
              <AArrowUp size={22} />
            </button>
          </div>
          <p lang="ar" dir="rtl" className="mt-3 font-quran sm:mt-0 leading-[2]" style={{ fontSize: `${1.75 * scale}rem` }}>
            ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ
          </p>
        </div>
      </Field>
    </>
  )
}

export function TextOptions({ onClose }: { onClose: () => void }) {
  const { t } = useLang()
  return (
    <Dialog title={t('display')} onClose={onClose}>
      <div className="grid gap-7">
        <TextControls />
      </div>
    </Dialog>
  )
}
