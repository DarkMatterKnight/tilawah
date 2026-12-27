import { getSurah } from '@/data/surahs'
import { num } from '@/lib/i18n'
import { BASMALA, getText, hasBasmala } from '@/lib/quran'
import { Link, useLang } from '@/lib/router'
import { usePlayer } from '@/player/engine'
import { useSettings } from '@/state/settings'
import { Cover } from './Cover'

export interface VerseActions {
  onPlay: (surah: number, ayah: number) => void
  onOpen: (surah: number, ayah: number) => void
}

interface Props extends VerseActions {
  verses: [surah: number, ayah: number][]
  /** Names and basmalas are left out where the page already shows them. */
  bare?: boolean
}

/** Verses one after another, as in a book, in the app's own Quran font. */
export function FlowingText({ verses, bare, onPlay, onOpen }: Props) {
  const { lang, t } = useLang()
  const current = usePlayer((s) => (s.status === 'idle' ? '' : `${s.surah}:${s.ayah}`))
  const scale = useSettings((s) => s.arabicFontScale)
  const surahs = [...new Set(verses.map(([s]) => s))]
  return surahs.map((s) => {
    const text = getText(s)
    const opens = !bare && verses.some(([x, a]) => x === s && a === 1)
    return (
      <div key={s} lang="ar" dir="rtl">
        {opens && (
          <Link to={`/surah/${s}`} className="my-3 block">
            <Cover surah={s} className="rounded-md text-center font-quran text-2xl leading-[1.9]">
              <span className="inline-block -translate-y-[0.12em]">{`سورة ${getSurah(s)!.nameArabic}`}</span>
            </Cover>
          </Link>
        )}
        {opens && hasBasmala(s) && <p className="text-center font-quran text-[1.5rem] leading-[2]">{BASMALA}</p>}
        <p className="text-justify font-quran leading-[2.1]" style={{ fontSize: `${1.6 * scale}rem` }}>
          {verses
            .filter(([x]) => x === s)
            .map(([, a]) => (
              <span key={a} data-verse={`${s}:${a}`} data-reciting={current === `${s}:${a}` || undefined} className="mushaf-part">
                <span onClick={() => onPlay(s, a)}>{text?.ar[a - 1]}</span>{' '}
                <button
                  className="mx-1 inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-raised px-1 align-middle font-sans text-xs leading-none text-soft"
                  onClick={() => onOpen(s, a)}
                  aria-label={t('verseN', { n: a })}
                  aria-haspopup="dialog"
                >
                  {num(a, lang)}
                </button>{' '}
              </span>
            ))}
        </p>
      </div>
    )
  })
}
