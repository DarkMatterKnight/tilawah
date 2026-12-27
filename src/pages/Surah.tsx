import { ALargeSmall, ArrowDown, ArrowUp, Bookmark, ChevronDown, LoaderCircle, Pause, Play, Repeat, Share2 } from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Cover, CoverName, Swatch } from '@/components/Cover'
import { MemoriseDialog, MemoriseStatus } from '@/components/Memorise'
import { NarrationPicker } from '@/components/NarrationPicker'
import { ReadingView } from '@/components/ReadingView'
import { AboutSurah, Passages } from '@/components/Related'
import { surahName, usableNarration } from '@/components/rows'
import { shareLink, VerseDialog } from '@/components/ShareDialog'
import { TextOptions } from '@/components/TextOptions'
import { Notice, Portrait } from '@/components/ui'
import { colours } from '@/data/covers'
import { getSurah } from '@/data/surahs'
import { count, num } from '@/lib/i18n'
import { pageOf } from '@/lib/pages'
import { BASMALA, getText, hasBasmala, loadText, type SurahText } from '@/lib/quran'
import { findNarration, findReciter, narrationLabel, type Lang } from '@/lib/reciters'
import { href, Link, navigate, useLang, useLocation, type Translate } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { toggleSurah, useFavorites } from '@/state/library'
import { useMemorise } from '@/state/memorise'
import { setSettings, useSettings, type TextView } from '@/state/settings'
import { useView } from '@/state/view'

export function SurahPage({ n }: { n: number }) {
  const surah = getSurah(n)!
  const { lang, t } = useLang()
  const { query } = useLocation()
  const preferred = useSettings((s) => s.narrationId)
  const saved = useFavorites((s) => s.surahNumbers.includes(n))
  const view: TextView = useSettings((s) => s.textView) ?? (lang === 'ar' ? 'arabic' : 'both')
  const [picking, setPicking] = useState(false)
  const [display, setDisplay] = useState(false)
  const [opened, setOpened] = useState(0)
  /** Verse to begin at, 0 for the last plan, or closed. */
  const [learning, setLearning] = useState<number | null>(null)

  const linked = Number(query.get('v')) || 0
  const target = linked >= 1 && linked <= surah.ayahCount ? linked : 0

  // Which recording this page plays: the one in the address, the one already
  // playing this surah, or the listener's usual one.
  const loadedNarration = usePlayer((s) => (s.surah === n ? s.narrationId : 0))
  const asked = Number(query.get('n')) || findReciter(Number(query.get('r')))?.narrations[0].id || 0
  const askedOk = findNarration(asked)?.narration.surahs.includes(n) ? asked : 0
  const narrationId = askedOk || loadedNarration || usableNarration(preferred, n)
  const found = findNarration(narrationId)
  const loaded = narrationId === loadedNarration
  const status = usePlayer((s) => s.status)
  const active = loaded && (status === 'playing' || status === 'loading')
  const unfollowed = usePlayer((s) => s.timings === null) && loaded

  const looping = usePlayer((s) => s.surah === n && s.loop !== null)
  const hideText = useMemorise((m) => m.hideText) && looping

  const { text, failed, retry } = useSurahText(n)
  const { listRef, back, follow } = useFollow(n, loaded)
  const { headerRef, past } = usePast()

  useEffect(() => {
    if (!target || !text) return
    document.getElementById(`v${target}`)?.scrollIntoView({ block: 'center' })
  }, [target, !text]) // eslint-disable-line react-hooks/exhaustive-deps

  const playFrom = useCallback(
    (ayah: number) => {
      follow()
      player.play(narrationId, n, ayah)
    },
    [narrationId, n, follow],
  )

  const press = () => {
    if (active) return player.pause()
    follow()
    if (loaded && status !== 'idle') player.resume()
    else player.play(narrationId, n, target)
  }

  /** The page with the verse being recited, linked to, or at the top of the screen. */
  const openMushaf = () => {
    const { surah: s, ayah, status: now } = usePlayer.getState()
    const top = [...document.querySelectorAll<HTMLElement>('.verse')].find((v) => v.getBoundingClientRect().bottom > pinned() + 24)
    const verse = s === n && now !== 'idle' && ayah ? ayah : past ? Number(top?.dataset.ayah) : target
    void navigate(href(`/page/${pageOf(n, verse || 1)}`, lang))
  }

  const choose = (id: number) => {
    if (loadedNarration) player.switchNarration(id)
    else setSettings({ narrationId: id })
    // The address no longer decides which recording to use.
    if (asked) void navigate(href(`/surah/${n}`, lang), { replace: true, keepScroll: true })
  }

  const name = surahName(surah, lang)
  const facts = [
    lang === 'en' && surah.nameEnglish,
    [count(surah.ayahCount, 'verse', lang), t(surah.revelationType === 'Meccan' ? 'meccan' : 'medinan')].join(lang === 'ar' ? '، ' : ', '),
  ].filter(Boolean)
  const narration = found?.narration
  const isHafs = narration?.name.en.startsWith('Hafs')

  return (
    <article className={colours(n)}>
      <header ref={headerRef} className="-mx-5 sm:mx-0 sm:mt-4 lg:mt-8">
        <Cover surah={n} moving={2} className="grid gap-6 px-5 pb-6 pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] sm:items-end sm:rounded-xl sm:p-10">
          <div className="[container-type:inline-size] sm:order-2 sm:self-center">
            <CoverName surah={n} most={36} />
          </div>
          <div className="min-w-0">
            <h1 className={lang === 'en' ? 'text-3xl font-semibold leading-tight sm:text-5xl' : 'sr-only'}>
              <span className="sr-only">{lang === 'en' ? 'Surah ' : 'سورة '}</span>
              {name}
            </h1>
            <p className={`flex flex-wrap gap-x-4 text-[0.9375rem] ${lang === 'en' ? 'mt-1.5' : ''}`}>
              {facts.map((f) => (
                <span key={f as string}>{f}</span>
              ))}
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
              <div className="flex items-center gap-1">
                <button data-play className="on-cover me-auto min-h-12 px-7 text-base" onClick={press}>
                  {loaded && status === 'loading' ? (
                    <LoaderCircle size={20} className="spin" />
                  ) : active ? (
                    <Pause size={20} fill="currentColor" />
                  ) : (
                    <Play size={20} fill="currentColor" />
                  )}
                  {active ? t('pause') : loaded ? t('continue') : target ? t('playFromVerse', { n: target }) : t('play')}
                </button>
                <button
                  className="on-cover-icon"
                  onClick={() => toggleSurah(n)}
                  aria-pressed={saved}
                  aria-label={t(saved ? 'removeSurah' : 'addSurah')}
                >
                  <Bookmark size={22} fill={saved ? 'currentColor' : 'none'} />
                </button>
                <button
                  className="on-cover-icon -me-2"
                  onClick={() => void shareLink(location.origin + href(`/surah/${n}`, lang), t('surahN', { name }), t('linkCopied'))}
                  aria-label={t('share')}
                >
                  <Share2 size={21} />
                </button>
              </div>
            </div>
          </div>
        </Cover>
      </header>

      <div id="surah-bar" className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-5 bg-page px-5 lg:top-0 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex min-h-14 max-w-[44rem] items-center gap-2 border-b sm:gap-3 border-line">
          <button
            className={`flex items-center gap-3 overflow-hidden text-start transition-[max-width,opacity] duration-200 ${past ? 'max-w-48 shrink-0 sm:shrink' : 'invisible -me-3 max-w-0 opacity-0'}`}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <Swatch surah={n} className="h-9 w-9 text-sm">
              {num(n, lang)}
            </Swatch>
            <span className="hidden truncate font-medium sm:block">{name}</span>
            <span className="sr-only sm:hidden">{name}</span>
          </button>
          <ReadingView value="verses" onMushaf={openMushaf} />
          <div className="ms-auto flex items-center" data-live>
            <button className="btn gap-2 px-2.5 text-ink hover:bg-raised" onClick={() => setLearning(0)} aria-haspopup="dialog">
              <Repeat size={18} />
              <span className="max-[384px]:sr-only">{t('memorise')}</span>
            </button>
            <button className="icon-btn -me-2" onClick={() => setDisplay(true)} aria-label={t('display')} aria-haspopup="dialog">
              <ALargeSmall size={24} />
            </button>
          </div>
        </div>
        {looping && (
          <div className="mx-auto max-w-[44rem] border-b border-line py-0.5">
            <MemoriseStatus />
          </div>
        )}
      </div>

      <div className="mx-auto max-w-[44rem]">
      {(unfollowed || (narration && !isHafs)) && (
        <p role="status" className="mt-4 text-sm leading-relaxed text-soft" data-live>
          {unfollowed ? t(narration?.hafsNumbering ? 'noFollow' : 'noFollowNarration') : t('textIsHafs')}
        </p>
      )}

      {hasBasmala(n) && (
        <p lang="ar" dir="rtl" className="mt-10 text-center font-quran text-3xl leading-[2] sm:text-4xl sm:leading-[2]">
          {BASMALA}
        </p>
      )}

      {text ? (
        <ol ref={listRef} aria-label={t('verseText')} className="mt-6">
          <Verses text={text} n={n} view={view} lang={lang} t={t} target={target} veiled={hideText} onPlay={playFrom} onOpen={setOpened} />
        </ol>
      ) : failed ? (
        <div className="mt-8">
          <Notice
            action={
              <button className="btn-action" onClick={retry}>
                {t('tryAgain')}
              </button>
            }
          >
            {t('loadFailed')}
          </Notice>
        </div>
      ) : (
        <div className="min-h-dvh" aria-busy="true" />
      )}

      <Passages surah={n} />
      <AboutSurah surah={surah} />

      <nav className="mt-10 grid grid-cols-2 gap-3" aria-label={t('surahs')}>
        {[getSurah(n - 1), getSurah(n + 1)].map((s, i) =>
          s ? (
            <Link key={s.number} to={`/surah/${s.number}`} className={`rounded-lg ${i ? 'col-start-2 text-end' : ''}`}>
              <Cover surah={s.number} className="h-full rounded-lg p-4 sm:p-5">
                <span className="block text-sm">{t(i ? 'nextSurah' : 'previousSurah')}</span>
                <span className="mt-0.5 block font-medium">{surahName(s, lang)}</span>
              </Cover>
            </Link>
          ) : null,
        )}
      </nav>
      </div>

      {back && (
        <button
          className="btn fixed bottom-[calc(var(--bottom)+0.75rem)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap bg-ink text-page"
          onClick={follow}
        >
          {back.below ? <ArrowDown size={18} /> : <ArrowUp size={18} />}
          {t('backToVerse', { n: back.ayah })}
        </button>
      )}
      {picking && <NarrationPicker surah={n} selected={narrationId} onChoose={choose} onClose={() => setPicking(false)} />}
      {display && <TextOptions onClose={() => setDisplay(false)} />}
      {opened > 0 && (
        <VerseDialog surah={n} ayah={opened} onPlay={playFrom} onMemorise={setLearning} onClose={() => setOpened(0)} />
      )}
      {learning !== null && (
        <MemoriseDialog
          surah={n}
          narrationId={narrationId}
          from={learning || undefined}
          onReciter={() => {
            setLearning(null)
            setPicking(true)
          }}
          onClose={() => setLearning(null)}
        />
      )}
    </article>
  )
}

interface VerseHandlers {
  onPlay: (ayah: number) => void
  onOpen: (ayah: number) => void
}

const Verses = memo(function Verses({
  text,
  n,
  view,
  lang,
  t,
  target,
  veiled,
  onPlay,
  onOpen,
}: VerseHandlers & { veiled: boolean; text: SurahText; n: number; view: TextView; lang: Lang; t: Translate; target: number }) {
  const scale = useSettings((s) => s.arabicFontScale)
  return text.ar.map((ar, i) => (
    <Verse
      key={i}
      n={n}
      ayah={i + 1}
      ar={ar}
      en={text.en[i]}
      view={view}
      lang={lang}
      t={t}
      scale={scale}
      linked={target === i + 1}
      veiled={veiled}
      onPlay={onPlay}
      onOpen={onOpen}
    />
  ))
})

const Verse = memo(function Verse(
  p: VerseHandlers & { n: number; ayah: number; ar: string; en: string; view: TextView; lang: Lang; t: Translate; scale: number; linked: boolean; veiled: boolean },
) {
  const reciting = usePlayer((s) => s.surah === p.n && s.ayah === p.ayah && s.status !== 'idle')
  const inRange = usePlayer((s) => s.loop !== null && s.loop.from <= p.ayah && p.ayah <= s.loop.to)
  const [peeking, setPeeking] = useState(false)
  const covered = p.veiled && inRange
  const hidden = covered && !peeking
  useEffect(() => setPeeking(false), [covered])
  // Tapping the text plays it; selecting some of it to copy must not.
  const tap = () => (covered ? setPeeking(!peeking) : window.getSelection()?.isCollapsed !== false && p.onPlay(p.ayah))
  return (
    <li
      id={`v${p.ayah}`}
      data-ayah={p.ayah}
      aria-current={reciting || undefined}
      className={`verse -mx-3 grid cursor-pointer grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2 rounded-md py-4 pe-4 ps-1 sm:gap-x-4 sm:ps-3 ${p.linked && !reciting ? 'bg-raised' : ''}`}
      onClick={tap}
    >
      <button
        className="flex h-11 w-11 items-center justify-center justify-self-center sm:mt-1"
        onClick={(e) => {
          e.stopPropagation()
          p.onOpen(p.ayah)
        }}
        aria-label={p.t('verseN', { n: p.ayah })}
        aria-haspopup="dialog"
      >
        <span className="verse-no flex h-8 min-w-8 items-center justify-center rounded-full bg-raised px-1.5 text-sm tabular-nums text-soft">
          {num(p.ayah, p.lang)}
        </span>
      </button>
      {hidden && (
        <button
          className="veil"
          aria-label={p.t('showVerse', { n: p.ayah })}
          onClick={(e) => {
            e.stopPropagation()
            setPeeking(true)
          }}
        />
      )}
      <div className={`min-w-0 self-center ${hidden ? 'veiled' : ''}`} aria-hidden={hidden || undefined}>
        {p.view !== 'translation' && (
          <p lang="ar" dir="rtl" className="verse-ar text-start font-quran leading-[2.15]" style={{ fontSize: `${1.75 * p.scale}rem` }}>
            {p.ar}
          </p>
        )}
        {p.view !== 'arabic' && (
          <p lang="en" dir="ltr" className={`text-left leading-relaxed ${p.view === 'both' ? 'mt-2 text-[0.9375rem] text-soft' : 'text-lg'}`}>
            {p.en}
          </p>
        )}
      </div>
    </li>
  )
})

function useSurahText(n: number) {
  const [state, setState] = useState<{ n: number; text?: SurahText; failed?: boolean }>(() => ({ n, text: getText(n) }))
  const load = useCallback(() => {
    const ready = getText(n)
    setState({ n, text: ready })
    if (ready) return
    loadText(n).then(
      (text) => setState({ n, text }),
      () => setState({ n, failed: true }),
    )
  }, [n])
  useEffect(load, [load])
  const text = state.n === n ? state.text : getText(n)
  return { text, failed: state.n === n && state.failed, retry: load }
}

/** Whether the cover has scrolled away, so the bar can say where you are. */
function usePast() {
  const headerRef = useRef<HTMLElement>(null)
  const [past, setPast] = useState(false)
  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { rootMargin: '-60px 0px 0px' })
    watch.observe(headerRef.current!)
    return () => watch.disconnect()
  }, [])
  return { headerRef, past }
}

/** Height of everything pinned to the top of the page. */
const pinned = () => {
  const bar = document.getElementById('surah-bar')
  return bar ? bar.offsetHeight + parseFloat(getComputedStyle(bar).top) : 0
}

/**
 * Keeps the recited verse in view. As soon as the listener scrolls by hand the
 * page stops moving and offers a way back instead.
 */
function useFollow(n: number, loaded: boolean) {
  const { lang } = useLang()
  const listRef = useRef<HTMLOListElement>(null)
  const following = useRef(true)
  const [back, setBack] = useState<{ ayah: number; below: boolean } | null>(null)

  const show = useCallback((ayah: number) => {
    const el = document.getElementById(`v${ayah}`)
    if (!el) return
    const box = el.getBoundingClientRect()
    const top = pinned()
    const room = window.innerHeight - top - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bottom')) || 0)
    // Centre a verse that fits; start a long one at its first line.
    const gap = Math.max(16, (room - box.height) / 2.6)
    window.scrollTo({ top: window.scrollY + box.top - top - gap, behavior: useView.getState().nowPlaying ? 'instant' : 'smooth' })
  }, [])

  const follow = useCallback(() => {
    following.current = true
    setBack(null)
    const { surah, ayah } = usePlayer.getState()
    if (surah === n && ayah) show(ayah)
  }, [n, show])

  useEffect(() => {
    following.current = true
    setBack(null)
  }, [n])

  useEffect(() => {
    const check = () => {
      const { surah, ayah, status } = usePlayer.getState()
      if (surah !== n || !ayah || status === 'idle') return setBack(null)
      const box = document.getElementById(`v${ayah}`)?.getBoundingClientRect()
      if (!box || following.current) return
      const visible = box.bottom > pinned() + 24 && box.top < window.innerHeight * 0.75
      if (visible) {
        following.current = true
        setBack(null)
      } else setBack({ ayah, below: box.top > 0 })
    }
    let timer = 0
    const byHand = () => {
      following.current = false
      window.clearTimeout(timer)
      timer = window.setTimeout(check, 350)
    }
    // Momentum keeps a phone scrolling after the finger lifts.
    const drifting = () => void (following.current || byHand())
    const byKey = (e: KeyboardEvent) => ['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key) && byHand()
    window.addEventListener('wheel', byHand, { passive: true })
    window.addEventListener('touchmove', byHand, { passive: true })
    window.addEventListener('scroll', drifting, { passive: true })
    window.addEventListener('keydown', byKey)
    const stop = usePlayer.subscribe((s, was) => {
      if (was.surah === n && s.surah !== n && was.status !== 'idle' && s.surah && following.current) {
        // The next surah began while the listener was reading along here.
        void navigate(href(`/surah/${s.surah}`, lang), { replace: true })
        return
      }
      if (s.surah !== n || s.ayah === was.ayah || !s.ayah) return
      if (following.current) show(s.ayah)
      else check()
    })
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('wheel', byHand)
      window.removeEventListener('touchmove', byHand)
      window.removeEventListener('scroll', drifting)
      window.removeEventListener('keydown', byKey)
      stop()
    }
  }, [n, lang, show])

  // Coming to a surah that is already playing: go to where it is.
  useEffect(() => {
    if (loaded && usePlayer.getState().ayah) follow()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])

  return { listRef, back, follow }
}
