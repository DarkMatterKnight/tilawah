import { ArrowRight, ArrowLeft, Pause, Play, type LucideIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type TouchEvent } from 'react'
import { Cover, Swatch } from '@/components/Cover'
import { MemoriseDialog, MemoriseStatus } from '@/components/Memorise'
import { NarrationPicker } from '@/components/NarrationPicker'
import { ReadingView } from '@/components/ReadingView'
import { surahName, usableNarration } from '@/components/rows'
import { VerseDialog } from '@/components/ShareDialog'
import { colours } from '@/data/covers'
import { getSurah, JUZ_STARTS } from '@/data/surahs'
import { num } from '@/lib/i18n'
import { firstOn, getRows, hasFont, loadFont, loadRows, PAGE_COUNT, pageOf, versesOn, type Row, type Segment } from '@/lib/pages'
import { BASMALA, getText, loadText } from '@/lib/quran'
import { findNarration } from '@/lib/reciters'
import { href, Link, navigate, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { useMemorise } from '@/state/memorise'
import { setSettings, useSettings } from '@/state/settings'

type Turn = 'next' | 'previous' | ''

/** One page of the Madinah Mushaf, line for line as it is printed. */
export function Mushaf({ page }: { page: number }) {
  const { lang, t } = useLang()
  const verses = versesOn(page)
  const [surah, ayah] = firstOn(page)
  const juz = JUZ_STARTS.reduce((n, [s, a], i) => (pageOf(s, a) <= page ? i + 1 : n), 1)
  const { rows, failed } = usePage(page)
  const preferred = useSettings((s) => s.narrationId)

  const status = usePlayer((s) => s.status)
  const now = usePlayer((s) => (s.status === 'idle' ? 0 : pageOf(s.surah, s.ayah)))
  const recited = usePlayer((s) => s.ayah)
  const loadedNarration = usePlayer((s) => (s.status === 'idle' ? 0 : s.narrationId))
  const looping = usePlayer((s) => s.loop !== null && s.status !== 'idle')
  const active = now === page && (status === 'playing' || status === 'loading')
  const shown = now === page ? usePlayer.getState().surah : surah
  const narrationFor = (s: number) =>
    loadedNarration && findNarration(loadedNarration)?.narration.surahs.includes(s) ? loadedNarration : usableNarration(preferred, s)

  const [opened, setOpened] = useState<[number, number] | null>(null)
  const [learning, setLearning] = useState<[number, number] | null>(null)
  const [picking, setPicking] = useState(0)
  const [turn, setTurn] = useState<Turn>('')

  const go = useCallback(
    (to: number) => {
      if (to < 1 || to > PAGE_COUNT || to === page) return
      setTurn(to > page ? 'next' : 'previous')
      // Replacing keeps Back as the way out, however many pages were turned.
      void navigate(href(`/page/${to}`, lang), { replace: true, keepScroll: window.scrollY < 200 })
    },
    [page, lang],
  )

  // Turn the page with the recitation, unless the reader has gone elsewhere.
  useEffect(
    () =>
      usePlayer.subscribe((s, was) => {
        if (s.status === 'idle' || !was.surah) return
        const to = pageOf(s.surah, s.ayah)
        if (to !== page && pageOf(was.surah, was.ayah) === page) go(to)
      }),
    [page, go],
  )

  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input, dialog, [role="radio"], [role="slider"]')) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      // Here the arrows turn pages; elsewhere they skip through the recording.
      e.preventDefault()
      e.stopImmediatePropagation()
      go(e.key === 'ArrowLeft' ? page + 1 : page - 1)
    }
    window.addEventListener('keydown', press, true)
    return () => window.removeEventListener('keydown', press, true)
  }, [page, go])

  const play = (s: number, a: number) => player.play(narrationFor(s), s, a)
  const swipe = useSwipe((toTheRight) => go(toTheRight ? page + 1 : page - 1))
  const name = surahName(getSurah(shown)!, lang)

  return (
    <article className={colours(shown)}>
      <h1 className="sr-only">
        {t('pageN', { n: page })}
        {lang === 'ar' ? '، ' : ', '}
        {t('surahN', { name: surahName(getSurah(surah)!, lang) })}
      </h1>
      <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-5 bg-page px-5 lg:top-0 lg:-mx-10 lg:px-10">
        <div className="mx-auto flex min-h-14 max-w-[44rem] items-center gap-3 border-b border-line">
          <Link to={`/surah/${shown}`} className="flex min-h-11 min-w-0 items-center gap-3">
            <Swatch surah={shown} className="h-9 w-9 text-sm">
              {num(shown, lang)}
            </Swatch>
            <span className="truncate font-medium">{name}</span>
          </Link>
          <div className="ms-auto flex shrink-0 items-center gap-2" data-live>
            <ReadingView
              value="mushaf"
              onVerses={() => {
                const [s, a] = now === page ? [shown, Math.max(1, recited)] : [surah, ayah]
                void navigate(href(`/surah/${s}${a > 1 ? `?v=${a}` : ''}`, lang))
              }}
            />
            <button
              className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-on-accent hover:opacity-90"
              onClick={() => (active ? player.pause() : now === page ? player.resume() : play(surah, ayah))}
              aria-label={t(active ? 'pause' : 'playPage')}
            >
              {active ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="translate-x-px" />}
            </button>
          </div>
        </div>
        {looping && (
          <div className="mx-auto max-w-[44rem] border-b border-line py-0.5">
            <MemoriseStatus />
          </div>
        )}
      </div>

      <div className="-mx-2 mt-4 overflow-x-clip px-2 sm:mx-auto sm:max-w-[31rem]" {...swipe}>
        <div key={page} className={`mushaf-page ${turn && `turn-${turn}`}`}>
          <p className="flex justify-between text-sm text-soft">
            <span>{t('juzN', { n: juz })}</span>
            <span>{t('surahN', { name: surahName(getSurah(verses[verses.length - 1][0])!, lang) })}</span>
          </p>
          {rows ? (
            <Lines page={page} rows={rows} onPlay={play} onOpen={(s, a) => setOpened([s, a])} />
          ) : (
            <Waiting page={page} failed={failed}>
              <PlainText verses={verses} onPlay={play} onOpen={(s, a) => setOpened([s, a])} />
            </Waiting>
          )}
        </div>
      </div>

      <PageNav page={page} go={go} />

      {now > 0 && now !== page && (
        <button
          className="btn fixed bottom-[calc(var(--bottom)+0.75rem)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap bg-ink text-page"
          onClick={() => go(now)}
          data-live
        >
          {now > page ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
          {t('backToPage', { n: now })}
        </button>
      )}
      {opened && (
        <VerseDialog
          surah={opened[0]}
          ayah={opened[1]}
          onPlay={(a) => play(opened[0], a)}
          onMemorise={(a) => setLearning([opened[0], a])}
          onClose={() => setOpened(null)}
        />
      )}
      {learning && (
        <MemoriseDialog
          surah={learning[0]}
          narrationId={narrationFor(learning[0])}
          from={learning[1]}
          onReciter={() => {
            setPicking(learning[0])
            setLearning(null)
          }}
          onClose={() => setLearning(null)}
        />
      )}
      {picking > 0 && (
        <NarrationPicker
          surah={picking}
          selected={narrationFor(picking)}
          onChoose={(id) => (loadedNarration && player.switchNarration(id) ? undefined : setSettings({ narrationId: id }))}
          onClose={() => setPicking(0)}
        />
      )}
    </article>
  )
}

/** The page's layout once its own font is ready, or word that it won't be. */
function usePage(page: number): { rows: Row[] | null; failed: boolean } {
  const [, settled] = useState(0)
  const failure = useRef(0)
  const rows = getRows(page)
  const complete = rows && hasFont(page)
  useEffect(() => {
    let gone = false
    const fail = () => {
      if (gone || hasFont(page)) return
      failure.current = page
      settled((n) => n + 1)
    }
    const timer = setTimeout(fail, 8000)
    Promise.all([loadRows(page), loadFont(page)]).then(() => !gone && settled((n) => n + 1), fail)
    // The pages either side, so turning is immediate.
    const ahead = setTimeout(() => {
      for (const p of [page + 1, page - 1]) if (p >= 1 && p <= PAGE_COUNT) void Promise.all([loadRows(p), loadFont(p)]).catch(() => {})
    }, 600)
    for (const s of new Set(versesOn(page).map(([n]) => n))) loadText(s).then(() => !gone && settled((n) => n + 1), () => {})
    return () => {
      gone = true
      clearTimeout(timer)
      clearTimeout(ahead)
    }
  }, [page])
  return { rows: complete ? rows : null, failed: failure.current === page }
}

function Waiting({ page, failed, children }: { page: number; failed: boolean; children: React.ReactNode }) {
  const { t } = useLang()
  return (
    <div className={`mushaf ${page < 3 ? 'mushaf-opening' : ''} ${failed ? '!h-auto' : 'mushaf-waiting'}`} aria-busy={!failed || undefined}>
      {failed && (
        <p role="status" className="py-3 text-sm leading-relaxed text-soft">
          {t('pageFallback')}
        </p>
      )}
      {children}
    </div>
  )
}

interface VerseActions {
  onPlay: (surah: number, ayah: number) => void
  onOpen: (surah: number, ayah: number) => void
}

function Lines({ page, rows, ...actions }: VerseActions & { page: number; rows: Row[] }) {
  const box = useRef<HTMLDivElement>(null)
  const current = usePlayer((s) => (s.status === 'idle' ? '' : `${s.surah}:${s.ayah}`))
  const { lang } = useLang()
  // On a small screen, keep the recited line in sight.
  useEffect(() => {
    box.current?.querySelector(`[data-verse="${current}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [current])
  return (
    <div ref={box} className={`mushaf ${page < 3 ? 'mushaf-opening' : ''}`} dir="rtl" style={{ '--page-font': `mushaf-${page}` } as CSSProperties}>
      {rows.map((row, i) =>
        row === 0 ? (
          <p key={i} lang="ar" className="mushaf-row font-quran">
            <span className="-translate-y-[0.2em] text-[0.92em]">{BASMALA}</span>
          </p>
        ) : typeof row === 'number' ? (
          <Link key={i} to={`/surah/${row}`} className="mushaf-row py-[0.12em]">
            <Cover surah={row} className="flex w-full items-center justify-center rounded-md">
              <span lang="ar" className="-translate-y-[0.08em] font-quran text-[0.85em] leading-none">
                سورة {getSurah(row)!.nameArabic}
              </span>
              {lang === 'en' && <span className="sr-only">Surah {getSurah(row)!.nameTransliteration}</span>}
            </Cover>
          </Link>
        ) : (
          <div key={i} className="mushaf-row mushaf-line">
            {row.map((segment) => (
              <Part key={`${segment[0]}:${segment[1]}`} segment={segment} {...actions} />
            ))}
          </div>
        ),
      )}
    </div>
  )
}

function Part({ segment: [surah, ayah, words, end], onPlay, onOpen }: VerseActions & { segment: Segment }) {
  const { t } = useLang()
  const reciting = usePlayer((s) => s.status !== 'idle' && s.surah === surah && s.ayah === ayah)
  const covered = usePlayer((s) => s.loop !== null && s.surah === surah && s.loop.from <= ayah && ayah <= s.loop.to)
  const hide = useMemorise((m) => m.hideText) && covered
  const [peek, setPeek] = useState(false)
  useEffect(() => setPeek(false), [hide])
  return (
    <span data-verse={`${surah}:${ayah}`} data-reciting={reciting || undefined} className="mushaf-part">
      {/* The font draws whole words from private codes, so readers get the real text instead. */}
      <span aria-hidden className={hide && !peek ? 'veiled-inline' : ''} onClick={() => (hide ? setPeek(!peek) : onPlay(surah, ayah))}>
        {words}
      </span>
      {end && (
        <button onClick={() => onOpen(surah, ayah)} aria-label={t('verseN', { n: ayah })} aria-haspopup="dialog">
          <span aria-hidden>{end}</span>
          <span lang="ar" className="sr-only">
            {getText(surah)?.ar[ayah - 1]}
          </span>
        </button>
      )}
    </span>
  )
}

/** The same verses in the app's own Quran font, wrapped to fit. */
function PlainText({ verses, onPlay, onOpen }: VerseActions & { verses: [number, number][] }) {
  const { lang, t } = useLang()
  const current = usePlayer((s) => (s.status === 'idle' ? '' : `${s.surah}:${s.ayah}`))
  const surahs = [...new Set(verses.map(([s]) => s))]
  return surahs.map((s) => (
    <div key={s} lang="ar" dir="rtl">
      {verses.some(([x, a]) => x === s && a === 1) && (
        <Cover surah={s} className="my-3 rounded-md text-center font-quran text-2xl leading-[1.9]">
          {`سورة ${getSurah(s)!.nameArabic}`}
        </Cover>
      )}
      <p className="text-justify font-quran text-[1.6rem] leading-[2.1]">
        {verses
          .filter(([x]) => x === s)
          .map(([, a]) => (
            <span key={a} data-verse={`${s}:${a}`} data-reciting={current === `${s}:${a}` || undefined} className="mushaf-part">
              <span onClick={() => onPlay(s, a)}>{getText(s)?.ar[a - 1]}</span>{' '}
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
  ))
}

/** Laid out like the book: the next page is to the left. */
function PageNav({ page, go }: { page: number; go: (page: number) => void }) {
  const { lang, t } = useLang()
  const [typed, setTyped] = useState<string | null>(null)
  const submit = () => {
    const n = Number((typed ?? '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))))
    setTyped(null)
    if (Number.isInteger(n)) go(n)
  }
  return (
    <nav dir="ltr" aria-label={t('mushaf')} className="mx-auto mt-4 flex max-w-[31rem] items-center justify-between gap-3">
      <Turner to={page + 1} label={t('nextPage')} go={go} Icon={ArrowLeft} />
      <form
        dir={lang === 'ar' ? 'rtl' : 'ltr'}
        className="flex items-center gap-2 text-[0.9375rem]"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <label htmlFor="page-number">{t('page')}</label>
        <input
          id="page-number"
          className="h-11 w-16 rounded-md border border-control bg-page text-center text-base tabular-nums"
          inputMode="numeric"
          autoComplete="off"
          value={typed ?? num(page, lang)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={() => typed !== null && submit()}
        />
        <span className="text-soft">{t('ofPages', { n: PAGE_COUNT })}</span>
      </form>
      <Turner to={page - 1} label={t('previousPage')} go={go} Icon={ArrowRight} />
    </nav>
  )
}

/** A real link, so it can be opened in a tab and found by search engines. */
function Turner({ to, label, go, Icon }: { to: number; label: string; go: (page: number) => void; Icon: LucideIcon }) {
  if (to < 1 || to > PAGE_COUNT) return <span className="w-14" />
  return (
    <Link
      to={`/page/${to}`}
      className="btn-quiet px-4"
      aria-label={label}
      onClick={(e) => {
        if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        e.preventDefault()
        go(to)
      }}
    >
      <Icon size={20} />
    </Link>
  )
}

/** The page follows the finger and turns once it has moved far enough. */
function useSwipe(turned: (toTheRight: boolean) => void) {
  const from = useRef<{ x: number; y: number; at: number; sideways: boolean | null } | null>(null)
  const move = (e: TouchEvent<HTMLElement>, x: number, animate: boolean) => {
    const el = e.currentTarget.firstElementChild as HTMLElement
    el.style.transition = animate ? 'transform 180ms ease-out' : 'none'
    el.style.transform = x ? `translateX(${x}px)` : ''
  }
  return {
    style: { touchAction: 'pan-y pinch-zoom' } as CSSProperties,
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      const [p] = [e.touches[0]]
      from.current = e.touches.length === 1 ? { x: p.clientX, y: p.clientY, at: Date.now(), sideways: null } : null
    },
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      const s = from.current
      if (!s) return
      const dx = e.touches[0].clientX - s.x
      const dy = e.touches[0].clientY - s.y
      if (s.sideways === null && Math.hypot(dx, dy) > 8) s.sideways = Math.abs(dx) > Math.abs(dy) * 1.2
      if (s.sideways) move(e, dx, false)
    },
    onTouchEnd: (e: TouchEvent<HTMLElement>) => {
      const s = from.current
      from.current = null
      if (!s?.sideways) return
      const dx = e.changedTouches[0].clientX - s.x
      const far = Math.abs(dx) > 70 || (Math.abs(dx) > 30 && Date.now() - s.at < 250)
      move(e, 0, true)
      if (far) turned(dx > 0)
    },
    onTouchCancel: (e: TouchEvent<HTMLElement>) => {
      from.current = null
      move(e, 0, true)
    },
  }
}
