import { ChevronDown, Pause, Play, Repeat } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Cover, CoverName } from '@/components/Cover'
import { NarrationPicker } from '@/components/NarrationPicker'
import { nameOf } from '@/components/Related'
import { usableNarration } from '@/components/rows'
import { Portrait } from '@/components/ui'
import { PASSAGES, type Passage as Known } from '@/data/aliases'
import { colours } from '@/data/covers'
import { num } from '@/lib/i18n'
import { pageOf } from '@/lib/pages'
import { getText, loadText } from '@/lib/quran'
import { DEFAULT_NARRATION, findNarration, narrationLabel } from '@/lib/reciters'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { getTimings } from '@/player/timings'
import { setSettings, useSettings } from '@/state/settings'

export const findPassage = (slug: string) => PASSAGES.find((p) => p.slug === slug)

/** A few verses on their own: they play, and stop where they end. */
export function Passage({ passage: { surah, from, to, name } }: { passage: Known }) {
  const { lang, t } = useLang()
  const preferred = useSettings((s) => s.narrationId)
  const wanted = usableNarration(preferred, surah)
  const [usable, setUsable] = useState(wanted)
  const [picking, setPicking] = useState(false)
  const [text, setText] = useState(() => getText(surah))
  useEffect(() => {
    loadText(surah).then(setText, () => {})
  }, [surah])
  // Without verse times a recording can't start in the middle of a surah.
  useEffect(() => {
    let gone = false
    const narration = findNarration(wanted)?.narration
    if (narration) void getTimings(narration, surah).then((times) => !gone && setUsable(times ? wanted : DEFAULT_NARRATION))
    return () => void (gone = true)
  }, [wanted, surah])

  const status = usePlayer((s) => s.status)
  const loop = usePlayer((s) => (s.surah === surah && s.loop?.from === from && s.loop.to === to ? s.loop : null))
  const active = loop !== null && (status === 'playing' || status === 'loading')
  const start = (rounds: number) => player.memorise(usable, surah, { from, to, each: 1, rounds, turn: false })
  const found = findNarration(usable)

  return (
    <article className={colours(surah)}>
      <Cover surah={surah} moving={2} className="-mx-5 grid gap-4 px-5 pb-6 pt-4 sm:mx-0 sm:mt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)] sm:items-end sm:rounded-xl sm:p-10 lg:mt-8">
        <div className="[container-type:inline-size] sm:order-2">
          <CoverName surah={surah} most={34} />
        </div>
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">{name[lang]}</h1>
          <p className="mt-2 text-[0.9375rem]">
            {t('surahN', { name: nameOf(surah, lang) })}
            {lang === 'ar' ? '، ' : ', '}
            {from === to ? t('verseN', { n: from }) : t('versesFromTo', { a: from, b: to })}
          </p>
          <div className="mt-6 grid gap-3" data-live>
            {found && (
              <button className="on-cover-quiet min-h-14 min-w-0 !justify-start !gap-3 py-1.5 !pe-4 !ps-2 text-start" onClick={() => setPicking(true)} aria-haspopup="dialog">
                <span className="sr-only">{t('changeReciter')}: </span>
                <Portrait reciter={found.reciter} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium leading-snug">{found.reciter.name[lang]}</span>
                  <span className="block truncate text-sm font-normal leading-snug">{narrationLabel(found.narration, lang)}</span>
                </span>
                <ChevronDown size={20} className="shrink-0" />
              </button>
            )}
            <div className="flex flex-wrap gap-3">
              <button data-play className="on-cover min-h-12 px-7" onClick={() => (active ? player.pause() : loop ? player.resume() : start(1))}>
                {active ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                {t(active ? 'pause' : 'play')}
              </button>
              <button className="on-cover-quiet min-h-12 px-5" aria-pressed={loop?.rounds === 0} onClick={() => (loop?.rounds === 0 ? player.stopMemorising() : start(0))}>
                <Repeat size={18} />
                {t(loop?.rounds === 0 ? 'stopRepeating' : 'repeatPassage')}
              </button>
            </div>
          </div>
        </div>
      </Cover>
      <ol className="mx-auto mt-8 max-w-[44rem]">
        {text?.ar.slice(from - 1, to).map((ar, i) => (
          <Verse key={i} surah={surah} ayah={from + i} ar={ar} en={lang === 'en' ? text.en[from - 1 + i] : ''} />
        ))}
      </ol>
      <p className="mx-auto mt-8 flex max-w-[44rem] flex-wrap gap-x-6">
        <Link to={`/surah/${surah}?v=${from}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t('readInSurah')}
        </Link>
        <Link to={`/page/${pageOf(surah, from)}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
          {t('pageN', { n: pageOf(surah, from) })}
        </Link>
      </p>
      {picking && (
        <NarrationPicker
          surah={surah}
          selected={usable}
          onChoose={(id) => (loop && player.switchNarration(id) ? undefined : setSettings({ narrationId: id }))}
          onClose={() => setPicking(false)}
        />
      )}
    </article>
  )
}

function Verse({ surah, ayah, ar, en }: { surah: number; ayah: number; ar: string; en: string }) {
  const { lang } = useLang()
  const reciting = usePlayer((s) => s.status !== 'idle' && s.surah === surah && s.ayah === ayah)
  const scale = useSettings((s) => s.arabicFontScale)
  return (
    <li className="verse -mx-3 rounded-md px-3 py-5" aria-current={reciting || undefined}>
      <p lang="ar" dir="rtl" className="verse-ar font-quran leading-[2.15]" style={{ fontSize: `${2 * scale}rem` }}>
        {ar} <span className="text-[0.7em] text-soft">﴿{num(ayah, 'ar')}﴾</span>
      </p>
      {en && (
        <p lang="en" dir="ltr" className="mt-3 text-lg leading-relaxed">
          <span className="text-soft">{num(ayah, lang)}. </span>
          {en}
        </p>
      )}
    </li>
  )
}
