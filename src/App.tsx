import { BookOpen, CircleUserRound, House, Library as LibraryIcon, Search as SearchIcon, Settings as SettingsIcon } from 'lucide-react'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { loadControls } from '@/components/controls'
import { Cover } from '@/components/Cover'
import { CurrentVerse } from '@/components/CurrentVerse'
import { Dock } from '@/components/Dock'
import { NowPlayingHost, warmNowPlaying } from '@/components/NowPlayingHost'
import { asked } from '@/components/Related'
import { surahName } from '@/components/rows'
import { Messages, Notice, say } from '@/components/ui'
import { findPassage, findRiwayah } from '@/data/aliases'
import { colours } from '@/data/covers'
import { getSurah } from '@/data/surahs'
import { fetchDay, nextPrayer, type Prayer } from '@/lib/prayer'
import { getMore, loadMore, needsMore } from '@/lib/more'
import { PAGE_COUNT } from '@/lib/pages'
import { loadReciters, useReciters } from '@/lib/reciters'
import { href, Link, navigate, useLang, useLocation } from '@/lib/router'
import { Home } from '@/pages/Home'
import { Mushaf } from '@/pages/Mushaf'
import { ReciterPage, Reciters } from '@/pages/Reciters'
import { SurahPage } from '@/pages/Surah'
import { Surahs } from '@/pages/Surahs'
import * as player from '@/player/engine'
import { usePlayer } from '@/player/engine'
import { followPages } from '@/player/follow'
import { setSettings, useSettings } from '@/state/settings'
import { openNowPlaying, useView } from '@/state/view'

const NAV = [
  { to: '/', label: 'home', Icon: House },
  { to: '/surahs', label: 'surahs', Icon: BookOpen },
  { to: '/reciters', label: 'reciters', Icon: CircleUserRound },
  { to: '/library', label: 'library', Icon: LibraryIcon },
] as const
const MORE = [
  { to: '/search', label: 'search', Icon: SearchIcon },
  { to: '/settings', label: 'settings', Icon: SettingsIcon },
] as const

export function App() {
  return (
    <Boundary>
      <Shell />
    </Boundary>
  )
}

function Shell() {
  const { lang, t } = useLang()
  const bottom = useRef<HTMLDivElement>(null)
  useDocument()
  useKeys()
  usePrayerAlerts()
  const finished = usePlayer((s) => s.khatamFinished)
  useEffect(() => {
    if (!finished) return
    say(t('khatamDone'))
    player.dismissKhatam()
  }, [finished, t])
  useEffect(() => player.setPlayerLanguage(lang), [lang])
  useEffect(() => followPages(() => say(t('khatamDone'))), [t])

  // Pages leave exactly enough room for whatever is docked at the bottom.
  useEffect(() => {
    const el = bottom.current!
    const measure = () => document.documentElement.style.setProperty('--bottom', `${el.offsetHeight}px`)
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadControls()
      warmNowPlaying()
      void loadMore().catch(() => {})
    }, 1500)
    return () => clearTimeout(timer)
  }, [])

  return (
    <>
      <a href="#main" className="btn-action sr-only z-50 focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:inline-flex focus:px-5">
        {t('skip')}
      </a>
      <SideBar />
      <header className="sticky top-0 z-30 bg-page pt-[env(safe-area-inset-top)] lg:hidden">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-2 px-5">
          <Wordmark className="me-auto sm:me-8" />
          <nav aria-label={t('appName')} className="me-auto hidden sm:flex">
            {NAV.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                className="flex min-h-11 items-center rounded-md px-3.5 text-[0.9375rem] text-soft hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:font-medium aria-[current=page]:text-ink"
              >
                {t(label)}
              </Link>
            ))}
          </nav>
          {MORE.map(({ to, label, Icon }) => (
            <Link key={to} to={to} className="icon-btn last:-me-2.5" aria-label={t(label)}>
              <Icon size={21} />
            </Link>
          ))}
        </div>
      </header>
      <div className="lg:ps-72">
        <Offline />
        <main id="main" tabIndex={-1} className="mx-auto min-h-dvh max-w-5xl px-5 pb-10 lg:max-w-6xl lg:px-10">
          <Page />
        </main>
        <Footer />
      </div>
      <div ref={bottom} className="fixed inset-x-0 bottom-0 z-30">
        <div className="absolute inset-x-0 bottom-full">
          <Messages />
        </div>
        <Dock />
        <nav aria-label={t('appName')} className="border-t border-line bg-page pb-[env(safe-area-inset-bottom)] sm:hidden">
          <ul className="grid grid-cols-4">
            {NAV.map(({ to, label, Icon }) => (
              <li key={to}>
                <Link
                  to={to}
                  className="group flex h-14 flex-col items-center justify-center gap-1 text-xs text-soft aria-[current=page]:font-medium aria-[current=page]:text-accent"
                >
                  <Icon size={22} strokeWidth={1.9} className="group-aria-[current=page]:stroke-[2.4]" />
                  {t(label)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* On wide screens the dock alone covers the home-indicator area. */}
        <div className="hidden bg-page sm:block sm:h-[env(safe-area-inset-bottom)]" />
      </div>
      <NowPlayingHost />
    </>
  )
}

function Wordmark({ className = '' }: { className?: string }) {
  const { lang } = useLang()
  return (
    <Link to="/" className={`flex min-h-11 items-center aria-[current=page]:text-ink ${className}`}>
      {lang === 'ar' ? (
        <span className="-translate-y-1 font-quran text-[1.75rem] leading-none">تلاوة</span>
      ) : (
        <span className="text-xl font-semibold">Tilawah</span>
      )}
    </Link>
  )
}

/** Wide screens: every section at hand, and the verse being recited. */
function SideBar() {
  const { t } = useLang()
  return (
    <div className="fixed bottom-[var(--bottom)] start-0 top-0 z-20 hidden w-72 flex-col gap-4 border-e border-line bg-page p-5 lg:flex">
      <Wordmark className="px-3" />
      <nav aria-label={t('appName')}>
        <ul className="grid gap-1">
          {[...NAV, ...MORE].map(({ to, label, Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="flex min-h-11 items-center gap-3 rounded-md px-3 text-[0.9375rem] text-soft hover:bg-raised hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:font-medium aria-[current=page]:text-ink"
              >
                <Icon size={20} />
                {t(label)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <NowCard />
    </div>
  )
}

function NowCard() {
  const { lang, t } = useLang()
  const started = usePlayer((s) => s.status !== 'idle')
  const surah = getSurah(usePlayer((s) => s.surah))
  if (!started || !surah) return null
  return (
    <button onClick={openNowPlaying} aria-label={t('openPlayer')} className="mt-auto min-h-0 flex-initial rounded-lg text-start">
      <Cover surah={surah.number} moving={0} className="flex h-full min-h-56 flex-col rounded-lg p-4">
        <span className="text-sm font-medium">{t('surahN', { name: surahName(surah, lang) })}</span>
        <div className="flex min-h-0 flex-1 overflow-hidden [mask-image:linear-gradient(#000_80%,transparent)]">
          <div className="m-auto w-full py-3">
            <CurrentVerse base={1.5} />
          </div>
        </div>
      </Cover>
    </button>
  )
}

function Page() {
  const { path } = useLocation()
  const [, section, id, extra, deeper] = path.split('/')
  const reciter = useReciters((s) => (section === 'reciter' ? s.list.find((r) => String(r.id) === id) : undefined))
  const missingList = useReciters((s) => !s.list.length)
  if (missingList && ['', 'reciter', 'reciters', 'teaching', 'riwayat'].includes(section)) return <ListFailed />
  const more = getMore()
  if (needsMore(path) && !more) return <Loading />
  if (more && reciter && extra !== undefined && deeper === undefined && asked(reciter.id, Number(extra)) && String(Number(extra)) === extra) {
    if (reciter.narrations.some((n) => n.surahs.includes(Number(extra)))) return <more.Recorded key={path} reciter={reciter} surah={Number(extra)} />
  }
  if (extra === undefined) {
    if (section === 'surah' && /^\d+$/.test(id ?? '') && getSurah(Number(id))) return <SurahPage key={id} n={Number(id)} />
    if (section === 'page' && /^[1-9]\d*$/.test(id ?? '') && Number(id) <= PAGE_COUNT) return <Mushaf page={Number(id)} />
    if (more && section === 'memorise' && /^[1-9]\d*$/.test(id ?? '') && getSurah(Number(id))) return <more.MemorisePage key={id} n={Number(id)} />
    if (more && section === 'riwayat' && id && findRiwayah(id)) return <more.Riwayah key={id} slug={id} />
    if (more && section === 'juz' && /^([1-9]|[12]\d|30)$/.test(id ?? '')) return <more.Juz key={id} juz={Number(id)} />
    if (reciter) return <ReciterPage key={id} reciter={reciter} />
    if (id === undefined) {
      const passage = findPassage(section)
      if (more && passage) return <more.Passage key={section} passage={passage} />
      if (section === '') return <Home />
      if (more && section === 'khatam') return <more.Khatam />
      if (more && section === 'memorise') return <more.MemoriseHome />
      if (more && section === 'teaching') return <more.Teaching />
      if (more && section === 'riwayat') return <more.Riwayat />
      if (more && section === 'short-surahs') return <more.ShortSurahs />
      if (more && section === 'mushaf') return <more.MushafHome />
      if (section === 'surahs') return <Surahs />
      if (section === 'reciters') return <Reciters />
      if (more && section === 'library') return <more.Library />
      if (more && section === 'settings') return <more.Settings />
      if (more && section === 'search') return <more.Search />
      if (more && section === 'about') return <more.About />
      if (more && section === 'privacy') return <more.Privacy />
    }
  }
  return <NotFound />
}

/** While a page's own code arrives; it says so if it can't. */
function Loading() {
  const { t } = useLang()
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading')
  const { path } = useLocation()
  useEffect(() => {
    if (state === 'loading') loadMore().then(() => setState('ready'), () => setState('failed'))
  }, [state])
  if (state === 'ready') return <Page key={path} />
  if (state === 'loading') return <div className="min-h-dvh" aria-busy="true" />
  return (
    <div className="pt-10">
      <Notice
        action={
          <button className="btn-action" onClick={() => setState('loading')}>
            {t('tryAgain')}
          </button>
        }
      >
        {t('loadFailed')}
      </Notice>
    </div>
  )
}

function ListFailed() {
  const { t } = useLang()
  return (
    <div className="pt-10">
      <Notice
        action={
          <button className="btn-action" onClick={() => void loadReciters().catch(() => {})}>
            {t('tryAgain')}
          </button>
        }
      >
        {t('loadFailed')}
      </Notice>
    </div>
  )
}

function NotFound() {
  const { t } = useLang()
  return (
    <div className="py-24 text-center">
      <h1 className="text-2xl font-semibold">{t('notFoundTitle')}</h1>
      <p className="mb-6 mt-2 text-soft">{t('notFoundBody')}</p>
      <Link to="/" className="btn-action">
        {t('goHome')}
      </Link>
    </div>
  )
}

interface InstallEvent extends Event {
  prompt: () => Promise<void>
}

function Footer() {
  const { lang, t } = useLang()
  const { path } = useLocation()
  const other = lang === 'ar' ? 'en' : 'ar'
  const [install, setInstall] = useState<InstallEvent | null>(null)
  const [ios, setIos] = useState(false)
  useEffect(() => {
    const keep = (e: Event) => {
      e.preventDefault()
      setInstall(e as InstallEvent)
    }
    window.addEventListener('beforeinstallprompt', keep)
    setIos(/iPhone|iPad/.test(navigator.userAgent) && !('standalone' in navigator && navigator.standalone))
    return () => window.removeEventListener('beforeinstallprompt', keep)
  }, [])
  return (
    <footer className="mx-auto max-w-5xl px-5 lg:max-w-6xl lg:px-10 pb-[calc(var(--bottom)+1.5rem)] text-sm text-soft">
      <div className="flex flex-wrap items-center gap-x-6 border-t border-line pt-3">
        <Link to="/about" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink">
          {t('about')}
        </Link>
        <Link to="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink">
          {t('privacy')}
        </Link>
        <a
          className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-ink"
          href={href(path, other)}
          hrefLang={other}
          lang={other}
          onClick={(e) => {
            e.preventDefault()
            setSettings({ language: other })
            void navigate(href(path, other), { replace: true, keepScroll: true })
          }}
        >
          {other === 'ar' ? 'العربية' : 'English'}
        </a>
        {install && (
          <button
            className="min-h-11 underline underline-offset-4 hover:text-ink"
            onClick={() => void install.prompt().then(() => setInstall(null))}
          >
            {t('install')}
          </button>
        )}
        {ios && !install && <p className="py-3">{t('installIos')}</p>}
      </div>
    </footer>
  )
}

function Offline() {
  const { t } = useLang()
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return (
    <div role="status">{offline && <p className="bg-raised px-5 py-2.5 text-center text-sm">{t('offline')}</p>}</div>
  )
}

/** Keeps the document in step: language, direction, theme, title. */
function useDocument(): void {
  const location = useLocation()
  const theme = useSettings((s) => s.themeMode)
  const playing = usePlayer((s) => s.surah)

  // The whole app takes on the colours of the surah being recited.
  useEffect(() => {
    if (!playing) return
    const { classList } = document.documentElement
    classList.remove(...[...classList].filter((c) => c.startsWith('pal-')))
    classList.add(colours(playing))
  }, [playing])

  useEffect(() => {
    document.documentElement.lang = location.lang
    document.documentElement.dir = location.lang === 'ar' ? 'rtl' : 'ltr'
  }, [location.lang])

  const arrived = useRef(location)
  useEffect(() => {
    // The first page arrives with its own title.
    if (location === arrived.current) return
    let current = true
    void import('@/lib/head').then(({ headFor }) => {
      if (!current) return
      const head = headFor(location)
      document.title = head.title
      document.querySelector('meta[name="description"]')?.setAttribute('content', head.description)
      const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
      if (canonical && head.canonical) canonical.href = head.canonical
    }, () => undefined)
    return () => void (current = false)
  }, [location])

  useEffect(() => {
    const dark = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const now = theme === 'system' ? (dark.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = now
      useView.setState({ dark: now === 'dark' })
      // Safari only notices a new tag, not a changed one.
      document.querySelector('meta[name="theme-color"]')?.remove()
      const meta = document.createElement('meta')
      meta.name = 'theme-color'
      meta.content = now === 'dark' ? '#0d0d10' : '#fbfbfc'
      document.head.append(meta)
    }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [theme])
}

/** Space plays and pauses, arrows skip 10 seconds, J and K change surah, M mutes. */
function useKeys(): void {
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (e.metaKey || e.ctrlKey || e.altKey || el.closest('input, textarea, select, button, a, dialog')) return
      const { status, position } = usePlayer.getState()
      if (status === 'idle') return
      const actions: Record<string, () => unknown> = {
        ' ': player.toggle,
        ArrowRight: () => player.seek(position + 10),
        ArrowLeft: () => player.seek(position - 10),
        k: () => player.step(1),
        j: player.previous,
        m: () => player.setVolume(useSettings.getState().volume ? 0 : 1),
      }
      const action = actions[e.key]
      if (!action) return
      e.preventDefault()
      action()
    }
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])
}

function usePrayerAlerts(): void {
  const { t } = useLang()
  const on = useSettings((s) => s.prayerNotifications)
  const place = useSettings((s) => s.place)
  useEffect(() => {
    if (!on || !place || !('Notification' in window) || Notification.permission !== 'granted') return
    let waiting: Prayer | null = null
    const check = async () => {
      const day = await fetchDay(place).catch(() => null)
      if (!day) return
      const { prayer } = nextPrayer(day)
      if (waiting && waiting !== prayer) {
        const registration = await navigator.serviceWorker?.getRegistration()
        void registration?.showNotification(t('prayerNow', { prayer: t(waiting) }), { icon: '/icon-192.png' })
      }
      waiting = prayer
    }
    void check()
    const timer = setInterval(() => void check(), 20_000)
    return () => clearInterval(timer)
  }, [on, place, t])
}

/** If something breaks, say so and offer a way on instead of a blank page. */
class Boundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError = () => ({ broken: true })
  componentDidCatch(error: unknown) {
    console.error(error)
  }
  render() {
    return this.state.broken ? <Broken /> : this.props.children
  }
}

function Broken() {
  const { t } = useLang()
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <p>{t('crashed')}</p>
      <button className="btn-action" onClick={() => window.location.reload()}>
        {t('reload')}
      </button>
    </div>
  )
}
