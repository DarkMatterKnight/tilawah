import { Pause, Play, Repeat } from 'lucide-react'
import { CoverHeader } from '@/components/CoverHeader'
import { ReciterChoice, useTimedNarration } from '@/components/ReciterChoice'
import { nameOf } from '@/components/Related'
import { VerseLines } from '@/components/VerseLines'
import type { Passage as Known } from '@/data/aliases'
import { colours } from '@/data/covers'
import { getSurah } from '@/data/surahs'
import { pageOf, type Part } from '@/lib/pages'
import { Link, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { setSettings, useSettings } from '@/state/settings'

const isWhole = (p: Part) => p.from === 1 && p.to === getSurah(p.surah)!.ayahCount

/** Verses known by a name of their own: each part plays, and stops where it ends. */
export function Passage({ passage: { parts, name } }: { passage: Known }) {
  const { lang, t } = useLang()
  const preferred = useSettings((s) => s.narrationId)
  const [first] = parts
  const narrationId = useTimedNarration(preferred, first.surah)
  const ours = usePlayer((s) => s.status !== 'idle' && parts.some((p) => p.surah === s.surah))
  const comma = lang === 'ar' ? '، ' : ', '
  const where = (p: Part) =>
    `${t('surahN', { name: nameOf(p.surah, lang) })}${isWhole(p) ? '' : `${comma}${p.from === p.to ? t('verseN', { n: p.from }) : t('versesFromTo', { a: p.from, b: p.to })}`}`
  // Whole surahs that follow each other play straight through.
  const through = parts.length > 1 && parts.every((p, i) => isWhole(p) && p.surah === first.surah + i)

  return (
    <article className={colours(first.surah)}>
      <CoverHeader surah={first.surah} title={name[lang]} note={parts.length === 1 ? where(first) : [...new Set(parts.map((p) => t('surahN', { name: nameOf(p.surah, lang) })))].join(comma)}>
        <ReciterChoice
          surah={first.surah}
          narrationId={narrationId}
          onChoose={(id) => (ours && player.switchNarration(id) ? undefined : setSettings({ narrationId: id }))}
        />
        {parts.length === 1 && <Controls part={first} narrationId={narrationId} onCover />}
        {through && (
          <button data-play className="on-cover min-h-12 justify-self-start px-7" onClick={() => player.play(narrationId, first.surah, 1)}>
            <Play size={20} fill="currentColor" />
            {t('play')}
          </button>
        )}
      </CoverHeader>
      <div className="mx-auto mt-6 max-w-[44rem]">
        {parts.map((p) => (
          <section key={`${p.surah}:${p.from}`} className={parts.length > 1 ? `${colours(p.surah)} mt-8` : ''}>
            {parts.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
                <h2 className="text-lg font-semibold">
                  <Link to={`/surah/${p.surah}${p.from > 1 ? `?v=${p.from}` : ''}`} className="hover:underline">
                    {where(p)}
                  </Link>
                </h2>
                <Controls part={p} narrationId={narrationId} />
              </div>
            )}
            <VerseLines {...p} />
          </section>
        ))}
        <p className="mt-6 flex flex-wrap gap-x-6">
          <Link to={`/surah/${first.surah}${first.from > 1 ? `?v=${first.from}` : ''}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('readInSurah')}
          </Link>
          <Link to={`/page/${pageOf(first.surah, first.from)}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('pageN', { n: pageOf(first.surah, first.from) })}
          </Link>
          <Link to={`/memorise/${first.surah}?v=${first.from}-${first.to}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
            {t('memorise')}
          </Link>
        </p>
      </div>
    </article>
  )
}

/** Play once, or repeat until stopped. */
export function Controls({ part: { surah, from, to }, narrationId, onCover }: { part: Part; narrationId: number; onCover?: boolean }) {
  const { t } = useLang()
  const status = usePlayer((s) => s.status)
  const loop = usePlayer((s) => (s.surah === surah && s.loop?.from === from && s.loop.to === to ? s.loop : null))
  const active = loop !== null && (status === 'playing' || status === 'loading')
  const start = (rounds: number) => player.memorise(narrationId, surah, { from, to, each: 1, rounds, turn: false })
  return (
    <div className="flex flex-wrap gap-2">
      <button
        data-play={onCover || undefined}
        className={onCover ? 'on-cover min-h-12 px-7' : 'btn-action px-4'}
        onClick={() => (active ? player.pause() : loop ? player.resume() : start(1))}
      >
        {active ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
        {t(active ? 'pause' : 'play')}
      </button>
      <button
        className={onCover ? 'on-cover-quiet min-h-12 px-5' : 'btn-quiet px-4'}
        aria-pressed={loop?.rounds === 0}
        onClick={() => (loop?.rounds === 0 ? player.stopMemorising() : start(0))}
      >
        <Repeat size={18} />
        {t(loop?.rounds === 0 ? 'stopRepeating' : 'repeatPassage')}
      </button>
    </div>
  )
}
