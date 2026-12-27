import { useLang } from '@/lib/router'
import { SegmentControl } from './controls'

type Props = { value: 'verses'; onMushaf: () => void; onVerses?: never } | { value: 'mushaf'; onVerses: () => void; onMushaf?: never }

/** The same place in the Quran, verse by verse or as a printed page. */
export function ReadingView({ value, onVerses, onMushaf }: Props) {
  const { t } = useLang()
  return (
    <SegmentControl
      label={t('readingView')}
      value={value}
      items={[
        { value: 'verses', label: t('verses') },
        { value: 'mushaf', label: t('mushaf') },
      ]}
      onChange={(i) => (i === 0 ? onVerses?.() : onMushaf?.())}
      className="w-auto"
    />
  )
}
