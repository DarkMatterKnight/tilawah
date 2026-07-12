import { useEffect } from 'react'
import { useRouteError } from 'react-router-dom'
import { tr } from '@/i18n'

const RELOAD_GUARD_KEY = 'tilawah:route-error-reload-at'
const RELOAD_GUARD_WINDOW_MS = 10_000

function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /dynamically imported module|Loading chunk|Importing a module script failed/i.test(message)
}

/**
 * A new deploy renames every hashed chunk, so a tab left open across a
 * release can reference a route chunk that no longer exists at that URL.
 * That's not a real crash, reloading once fetches the current build. Guard
 * against a reload loop (e.g. a genuinely offline user) with a timestamp so
 * it only auto-reloads once per 10s before falling back to the manual screen.
 */
export function RouteError() {
  const error = useRouteError()
  const staleChunk = isChunkLoadError(error)

  useEffect(() => {
    if (!staleChunk) return
    const lastAttempt = Number(sessionStorage.getItem(RELOAD_GUARD_KEY) ?? 0)
    if (Date.now() - lastAttempt < RELOAD_GUARD_WINDOW_MS) return
    sessionStorage.setItem(RELOAD_GUARD_KEY, String(Date.now()))
    window.location.reload()
  }, [staleChunk])

  return (
    <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-bg-base px-6 text-center">
      <p dir="rtl" className="font-naskh text-4xl text-gold">
        تلاوة
      </p>
      <p className="text-sm text-text-secondary">{tr(staleChunk ? 'error.stale' : 'error.crashed')}</p>
      {!staleChunk && (
        <button
          onClick={() => window.location.reload()}
          className="rounded-pill bg-primary px-6 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-primary-dim"
        >
          {tr('error.reload')}
        </button>
      )}
    </div>
  )
}
