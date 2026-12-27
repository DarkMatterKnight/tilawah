import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { App } from './App'
import { loadReciters, refreshReciters } from './lib/reciters'
import { parse, prepare, setupRouter } from './lib/router'
import { dropLegacyCaches } from './lib/storage'
import { setupPlayer } from './player/engine'
import './styles/app.css'

async function start(): Promise<void> {
  dropLegacyCaches()
  setupPlayer()
  setupRouter()
  // The pre-built page is already on screen. Fetch what it needs first, so the
  // app takes over with the same content and nothing jumps.
  await Promise.allSettled([loadReciters(), prepare(parse(location.pathname).path)])
  const y = (history.state as { y?: number } | null)?.y ?? window.scrollY
  flushSync(() => createRoot(document.getElementById('root')!).render(<App />))
  document.documentElement.classList.add('ready')
  try {
    sessionStorage.removeItem('reloads')
  } catch {
    // Storage is off; nothing to clear.
  }
  if (!new URLSearchParams(location.search).has('v')) window.scrollTo(0, y)
  if (import.meta.env.PROD) void navigator.serviceWorker?.register('/sw.js').catch(() => {})
  setTimeout(() => void refreshReciters(), 3_000)
}

void start()
