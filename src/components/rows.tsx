import { ChevronRight, LoaderCircle, Pause, Play } from 'lucide-react'
import type { Surah } from '@/data/surahs'
import { arabicDigits, count } from '@/lib/i18n'
import { findNarration, type Lang, type Reciter } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { useSettings } from '@/state/settings'
import { DEFAULT_NARRATION } from '@/lib/reciters'
import { colours } from '@/data/covers'
import { Cover, CoverName, Swatch } from './Cover'
import { Portrait } from './ui'

export const surahName = (s: Surah, lang: Lang) => (lang === 'ar' ? s.nameArabic : s.nameTransliteration)

/** The listener's narration if it includes this surah, otherwise the default. */
export const usableNarration = (id: number, surah: number) =>
  findNarration(id)?.narration.surahs.includes(surah) ? id : DEFAULT_NARRATION

export function PlayButton({ surah, narrationId }: { surah: Surah; narrationId?: number }) {
  const { lang, t } = useLang()
  const preferred = useSettings((s) => s.narrationId)
  const id = narrationId ?? usableNarration(preferred, surah.number)
  const status = usePlayer((s) => (s.surah === surah.number && (!narrationId || s.narrationId === id) ? s.status : 'idle'))
  const active = status === 'playing' || status === 'loading'
  return (
    <button
      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${active ? 'bg-accent text-on-accent' : 'text-ink hover:bg-pressed'}`}
      aria-label={active ? t('pause') : t('playSurah', { name: surahName(surah, lang) })}
      onClick={() => (active ? player.pause() : player.play(narrationId ? id : status === 'idle' ? id : usePlayer.getState().narrationId, surah.number))}
    >
      {status === 'loading' ? (
        <LoaderCircle size={20} className="spin" />
      ) : active ? (
        <Pause size={20} fill="currentColor" />
      ) : (
        <Play size={20} fill="currentColor" className="translate-x-px" />
      )}
    </button>
  )
}

/** One surah in any list: open it to read, or play it straight away. */
export function SurahRow({ surah, narrationId, note }: { surah: Surah; narrationId?: number; note?: string }) {
  const { lang } = useLang()
  const facts = count(surah.ayahCount, 'verse', lang)
  return (
    <li className={`row flex items-center gap-1 ${colours(surah.number)}`}>
      <Link
        to={`/surah/${surah.number}${narrationId ? `?n=${narrationId}` : ''}`}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-2"
      >
        <Swatch surah={surah.number}>{lang === 'ar' ? arabicDigits(surah.number) : surah.number}</Swatch>
        {lang === 'en' ? (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{surah.nameTransliteration}</span>
              <span className="block truncate text-sm text-soft">
                {note ?? (
                  <>
                    {surah.nameEnglish}
                    <span className="hidden sm:inline">, {facts}</span>
                  </>
                )}
              </span>
            </span>
            <span lang="ar" dir="rtl" className="hidden shrink-0 pe-2 font-quran text-2xl leading-none min-[380px]:block">
              {surah.nameArabic}
            </span>
          </>
        ) : (
          <span className="min-w-0 flex-1">
            <span className="block truncate font-quran text-2xl leading-[1.5]">{surah.nameArabic}</span>
            <span className="block truncate text-sm text-soft">{note ?? facts}</span>
          </span>
        )}
      </Link>
      <PlayButton surah={surah} narrationId={narrationId} />
    </li>
  )
}

/** One surah as a cover, for short selections. */
export function SurahCard({ surah, narrationId, note }: { surah: Surah; narrationId?: number; note?: string }) {
  const { lang } = useLang()
  const to = `/surah/${surah.number}${narrationId ? `?n=${narrationId}` : ''}`
  return (
    <li>
      <Link to={to} className="block rounded-lg" tabIndex={-1} aria-hidden>
        <Cover surah={surah.number} className="flex aspect-square items-center justify-center rounded-lg px-2">
          <CoverName surah={surah.number} className="-translate-y-[6%]" />
        </Cover>
      </Link>
      <div className={`mt-2 flex items-center gap-1 ${colours(surah.number)}`}>
        <Link to={to} className="min-w-0 flex-1 rounded-sm hover:underline">
          <span className={`block truncate font-medium ${lang === 'ar' ? 'leading-relaxed' : ''}`}>{surahName(surah, lang)}</span>
          <span className="block truncate text-sm text-soft">{note ?? (lang === 'en' ? surah.nameEnglish : count(surah.ayahCount, 'verse', lang))}</span>
        </Link>
        <PlayButton surah={surah} narrationId={narrationId} />
      </div>
    </li>
  )
}

export function ReciterRow({ reciter }: { reciter: Reciter }) {
  const { lang } = useLang()
  const [first, ...more] = reciter.narrations
  return (
    <li className="row">
      <Link to={`/reciter/${reciter.id}`} className="flex min-h-16 items-center gap-3 py-2">
        <Portrait reciter={reciter} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{reciter.name[lang]}</span>
          {/* Hafs is what listeners expect, so only other cases are worth a line. */}
          {(more.length > 0 || !first.name.en.startsWith('Hafs')) && (
            <span className="block truncate text-sm text-soft">
              {more.length ? count(more.length + 1, 'narration', lang) : first.name[lang]}
            </span>
          )}
        </span>
        <ChevronRight size={18} className="shrink-0 text-soft rtl:rotate-180" />
      </Link>
    </li>
  )
}

export const listClass = 'grid grid-cols-1 sm:grid-cols-2 sm:gap-x-10'
