import { ALargeSmall, ArrowDown, ArrowUp, Bookmark, ChevronDown, LoaderCircle, Pause, Play, Share2 } from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { NarrationPicker } from '@/components/NarrationPicker'
import { surahName, usableNarration } from '@/components/rows'
import { shareLink, ShareVerse } from '@/components/ShareDialog'
import { TextOptions } from '@/components/TextOptions'
import { Notice, Portrait } from '@/components/ui'
import { getSurah } from '@/data/surahs'
import { count, num } from '@/lib/i18n'
import { BASMALA, getText, hasBasmala, loadText, type SurahText } from '@/lib/quran'
import { findNarration, findReciter, narrationLabel, type Lang } from '@/lib/reciters'
import { href, Link, navigate, useLang, useLocation, type Translate } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { toggleSurah, useFavorites } from '@/state/library'
import { setSettings, useSettings, type TextView } from '@/state/settings'

export function SurahPage({ n }: { n: number }) {
  const surah = getSurah(n)!
  const { lang, t } = useLang()
  const { query } = useLocation()
  const preferred = useSettings((s) => s.narrationId)
  const saved = useFavorites((s) => s.surahNumbers.includes(n))
  const view: TextView = useSettings((s) => s.textView) ?? (lang === 'ar' ? 'arabic' : 'both')
  const [picking, setPicking] = useState(false)
  const [display, setDisplay] = useState(false)
  const [sharing, setSharing] = useState(0)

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

  const { text, failed, retry } = useSurahText(n)
  const { listRef, back, follow } = useFollow(n, loaded)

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

  const choose = (id: number) => {
    if (loadedNarration) player.switchNarration(id)
    else setSettings({ narrationId: id })
    // The address no longer decides which recording to use.
    if (asked) void navigate(href(`/surah/${n}`, lang), { replace: true, keepScroll: true })
  }

  const name = surahName(surah, lang)
  const facts = [
    lang === 'en' && surah.nameEnglish,
    count(surah.ayahCount, 'verse', lang),
    t(surah.revelationType === 'Meccan' ? 'meccan' : 'medinan'),
  ].filter(Boolean)
  const narration = found?.narration
  const isHafs = narration?.name.en.startsWith('Hafs')

  return (
    <article className="mx-auto max-w-[44rem]">
      <header className="pt-6 sm:pt-10">
        {lang === 'en' ? (
          <div className="flex items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-[1.75rem] font-semibold leading-tight sm:text-4xl"><span className="sr-only">Surah </span>
                {name}
              </h1>
              <p className="mt-1.5 text-[0.9375rem] text-soft">{facts.join(' · ')}</p>
            </div>
            <p lang="ar" dir="rtl" aria-hidden className="shrink-0 font-quran text-[2.75rem] leading-[1.3] sm:text-6xl sm:leading-[1.3]">
              {surah.nameArabic}
            </p>
          </div>
        ) : (
          <div className="text-center">
            <h1 className="font-quran text-6xl leading-[2] sm:text-7xl sm:leading-[2]">
              <span className="sr-only">سورة </span>
              {surah.nameArabic}
            </h1>
            <p className="text-[0.9375rem] text-soft">{facts.join(' · ')}</p>
          </div>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center" data-live>
          {found && (
            <button
              className="flex min-h-14 min-w-0 items-center gap-3 rounded-full bg-raised py-1.5 pe-4 ps-1.5 text-start hover:bg-pressed sm:order-2"
              onClick={() => setPicking(true)}
              aria-haspopup="dialog"
            >
              <span className="sr-only">{t('changeReciter')}: </span>
              <Portrait reciter={found.reciter} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium leading-snug">{found.reciter.name[lang]}</span>
                <span className="block truncate text-sm leading-snug text-soft">{narrationLabel(found.narration, lang)}</span>
              </span>
              <ChevronDown size={20} className="shrink-0 text-soft" />
            </button>
          )}
          <div className="flex items-center justify-between gap-2 sm:contents">
            <button className="btn-action min-h-14 px-7 text-base sm:order-1" onClick={press}>
              {loaded && status === 'loading' ? (
                <LoaderCircle size={20} className="spin" />
              ) : active ? (
                <Pause size={20} fill="currentColor" />
              ) : (
                <Play size={20} fill="currentColor" />
              )}
              {active ? t('pause') : loaded ? t('continue') : target ? t('playFromVerse', { n: target }) : t('play')}
            </button>
            <div className="flex sm:order-3">
              <button className="icon-btn" onClick={() => setDisplay(true)} aria-label={t('display')} aria-haspopup="dialog">
                <ALargeSmall size={24} />
              </button>
              <button
                className="icon-btn"
                onClick={() => toggleSurah(n)}
                aria-pressed={saved}
                aria-label={t(saved ? 'removeSurah' : 'addSurah')}
              >
                <Bookmark size={21} fill={saved ? 'currentColor' : 'none'} />
              </button>
              <button
                className="icon-btn"
                onClick={() => void shareLink(location.origin + href(`/surah/${n}`, lang), t('surahN', { name }), t('linkCopied'))}
                aria-label={t('share')}
              >
                <Share2 size={20} />
              </button>
            </div>
          </div>
        </div>
        {(unfollowed || (narration && !isHafs)) && (
          <p role="status" className="mt-4 text-sm leading-relaxed text-soft">
            {unfollowed ? t(narration?.hafsNumbering ? 'noFollow' : 'noFollowNarration') : t('textIsHafs')}
          </p>
        )}
      </header>

      {hasBasmala(n) && (
        <p lang="ar" dir="rtl" className="mt-10 text-center font-quran text-3xl leading-[2] sm:text-4xl sm:leading-[2]">
          {BASMALA}
        </p>
      )}

      {text ? (
        <ol ref={listRef} aria-label={t('verseText')} className="mt-6">
          <Verses text={text} n={n} view={view} lang={lang} t={t} target={target} onPlay={playFrom} onShare={setSharing} />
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

      <nav className="mt-10 grid grid-cols-2 gap-3" aria-label={t('surahs')}>
        {[getSurah(n - 1), getSurah(n + 1)].map((s, i) =>
          s ? (
            <Link key={s.number} to={`/surah/${s.number}`} className={`rounded-md bg-raised p-4 hover:bg-pressed ${i ? 'col-start-2 text-end' : ''}`}>
              <span className="block text-sm text-soft">{t(i ? 'nextSurah' : 'previousSurah')}</span>
              <span className="mt-0.5 block font-medium">{surahName(s, lang)}</span>
            </Link>
          ) : null,
        )}
      </nav>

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
      {sharing > 0 && <ShareVerse surah={n} ayah={sharing} onClose={() => setSharing(0)} />}
    </article>
  )
}

interface VerseHandlers {
  onPlay: (ayah: number) => void
  onShare: (ayah: number) => void
}

const Verses = memo(function Verses({
  text,
  n,
  view,
  lang,
  t,
  target,
  onPlay,
  onShare,
}: VerseHandlers & { text: SurahText; n: number; view: TextView; lang: Lang; t: Translate; target: number }) {
  const scale = useSettings((s) => s.arabicFontScale)
  return text.ar.map((ar, i) => (
    <Verse key={i} n={n} ayah={i + 1} ar={ar} en={text.en[i]} view={view} lang={lang} t={t} scale={scale} linked={target === i + 1} onPlay={onPlay} onShare={onShare} />
  ))
})

const Verse = memo(function Verse(
  p: VerseHandlers & { n: number; ayah: number; ar: string; en: string; view: TextView; lang: Lang; t: Translate; scale: number; linked: boolean },
) {
  const reciting = usePlayer((s) => s.surah === p.n && s.ayah === p.ayah && s.status !== 'idle')
  // Tapping the text plays it; selecting some of it to copy must not.
  const tap = () => window.getSelection()?.isCollapsed !== false && p.onPlay(p.ayah)
  return (
    <li
      id={`v${p.ayah}`}
      data-ayah={p.ayah}
      aria-current={reciting || undefined}
      className={`verse -mx-3 grid cursor-pointer grid-cols-[2.75rem_minmax(0,1fr)] gap-x-2 rounded-md py-4 pe-4 ps-1 sm:gap-x-4 sm:ps-3 ${p.linked && !reciting ? 'bg-raised' : ''}`}
      onClick={tap}
    >
      <div className="flex flex-col items-center gap-0.5">
        <button
          className="flex h-11 w-11 items-center justify-center"
          onClick={(e) => {
            e.stopPropagation()
            p.onPlay(p.ayah)
          }}
          aria-label={p.t('playFromVerse', { n: p.ayah })}
        >
          <span className="verse-no flex h-8 min-w-8 items-center justify-center rounded-full bg-raised px-1.5 text-sm tabular-nums text-soft">
            {num(p.ayah, p.lang)}
          </span>
        </button>
        <button
          className="flex h-11 w-11 items-center justify-center rounded-full text-soft hover:text-ink"
          onClick={(e) => {
            e.stopPropagation()
            p.onShare(p.ayah)
          }}
          aria-label={p.t('shareVerse', { n: p.ayah })}
        >
          <Share2 size={16} />
        </button>
      </div>
      <div className="min-w-0 self-center">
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
    const top = 56
    const room = window.innerHeight - top - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bottom')) || 0)
    // Centre a verse that fits; start a long one at its first line.
    const gap = Math.max(16, (room - box.height) / 2.6)
    window.scrollTo({ top: window.scrollY + box.top - top - gap, behavior: 'smooth' })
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
      const visible = box.bottom > 80 && box.top < window.innerHeight * 0.75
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
