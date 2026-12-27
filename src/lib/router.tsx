import { createContext, useCallback, useContext, useSyncExternalStore, type AnchorHTMLAttributes } from 'react'
import { flushSync } from 'react-dom'
import { translate, type Key } from './i18n'
import { PASSAGES } from '@/data/aliases'
import { juzParts, loadPage, loadRows, versesOn, PAGE_COUNT } from './pages'
import { loadText } from './quran'
import type { Lang } from './reciters'
import { loadMore, needsMore } from './more'
import { loadControls } from '@/components/controls'
import { useView } from '@/state/view'

// The language is part of the address: /surah/18 and /ar/surah/18.

export interface Location {
  lang: Lang
  path: string
  query: URLSearchParams
}

export function parse(url: string): Location {
  const [pathname, search = ''] = url.split('?')
  const clean = pathname.replace(/\/+$/, '') || '/'
  const arabic = clean === '/ar' || clean.startsWith('/ar/')
  return { lang: arabic ? 'ar' : 'en', path: arabic ? clean.slice(3) || '/' : clean, query: new URLSearchParams(search) }
}

export const href = (path: string, lang: Lang) => (lang === 'en' ? path : path === '/' ? '/ar' : `/ar${path}`)

let current: Location | null = null
let shown = '' // the address of the page on screen
const listeners = new Set<() => void>()
const read = () => (current ??= parse(window.location.pathname + window.location.search))

function update(): void {
  current = null
  shown = window.location.pathname + window.location.search
  flushSync(() => listeners.forEach((fn) => fn()))
}

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => void listeners.delete(fn)
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Fetches what a page needs so it appears complete instead of filling in. */
export function prepare(path: string): Promise<unknown> {
  return needsMore(path) ? Promise.all([loadMore(), prepareData(path)]) : prepareData(path)
}

function prepareData(path: string): Promise<unknown> {
  const surah = /^\/surah\/(\d+)$/.exec(path)
  if (surah) return loadText(Number(surah[1]))
  const page = Number(/^\/page\/(\d+)$/.exec(path)?.[1])
  if (page >= 1 && page <= PAGE_COUNT) {
    const texts = [...new Set(versesOn(page).map(([s]) => s))].map(loadText)
    // The font comes from another site, so never wait long for it.
    return Promise.all([loadRows(page), ...texts, Promise.race([loadPage(page).catch(() => {}), wait(2500)])])
  }
  const juz = Number(/^\/juz\/(\d+)$/.exec(path)?.[1])
  const passage = PASSAGES.find((p) => path === `/${p.slug}`)
  const plan = Number(/^\/memorise\/(\d+)$/.exec(path)?.[1])
  const texts =
    juz >= 1 && juz <= 30
      ? juzParts(juz).map((p) => p.surah)
      : passage
        ? passage.parts.map((p) => p.surah)
        : path === '/short-surahs'
          ? Array.from({ length: 22 }, (_, i) => 93 + i)
          : plan >= 1 && plan <= 114
            ? [plan]
            : []
  if (texts.length) return Promise.all([...[...new Set(texts)].map(loadText), plan ? loadControls() : null])
  return path === '/settings' || path === '/surahs' ? loadControls() : Promise.resolve()
}

export async function navigate(url: string, options: { replace?: boolean; keepScroll?: boolean } = {}): Promise<void> {
  // Give the next page a moment to be ready, but never hold up a slow network.
  await Promise.race([prepare(parse(url).path).catch(() => {}), wait(300)])
  if (options.replace) window.history.replaceState(window.history.state, '', url)
  else {
    saveScroll()
    window.history.pushState(null, '', url)
  }
  // Before the page changes, so a page that opens at a verse can scroll to it.
  if (!options.keepScroll) window.scrollTo(0, 0)
  update()
  if (!options.keepScroll) {
    document.getElementById('main')?.focus({ preventScroll: true })
  }
}

const saveScroll = () => window.history.replaceState({ y: window.scrollY }, '')

export function setupRouter(): void {
  window.history.scrollRestoration = 'manual'
  shown = window.location.pathname + window.location.search
  let timer = 0
  window.addEventListener(
    'scroll',
    () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(saveScroll, 120)
    },
    { passive: true },
  )
  window.addEventListener('popstate', async (event) => {
    window.clearTimeout(timer)
    if (useView.getState().nowPlaying) {
      // Back closed the full-screen player. The page underneath may have moved
      // on to another surah meanwhile, so keep that page and its address.
      useView.setState({ nowPlaying: false })
      window.history.replaceState(event.state, '', shown)
      return
    }
    const y = (event.state as { y?: number } | null)?.y ?? 0
    await Promise.race([prepare(parse(window.location.pathname).path).catch(() => {}), wait(300)])
    update()
    window.scrollTo(0, y)
  })
}

const ServerLocation = createContext<Location | null>(null)
export const ServerLocationProvider = ServerLocation.Provider

export function useLocation(): Location {
  const server = useContext(ServerLocation)
  return useSyncExternalStore(subscribe, read, () => server!)
}

export type Translate = (key: Key, vars?: Record<string, string | number>) => string

export function useLang(): { lang: Lang; t: Translate } {
  const { lang } = useLocation()
  const t = useCallback<Translate>((key, vars) => translate(lang, key, vars), [lang])
  return { lang, t }
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  /** Address without the language prefix. */
  to: string
}

export function Link({ to, onClick, ...rest }: LinkProps) {
  const { lang, path } = useLocation()
  const url = href(to, lang)
  const target = to.split('?')[0]
  return (
    <a
      {...rest}
      href={url}
      aria-current={target === path ? 'page' : undefined}
      onPointerEnter={() => void prepare(target).catch(() => {})}
      onClick={(event) => {
        onClick?.(event)
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        void navigate(url)
      }}
    />
  )
}
