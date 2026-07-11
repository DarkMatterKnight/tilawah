import { useEffect, useRef } from 'react'
import {
  useSettingsStore,
  THEME_COLOR,
  IDENTITY_THEME_COLOR,
  type ThemeMode,
  type DarkTheme,
  type Identity,
} from '@/store/settingsStore'
import { usePlayerStore } from '@/store/playerStore'

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Resolve the concrete theme name to apply on <html data-theme>. */
export function resolveTheme(mode: ThemeMode, darkTheme: DarkTheme): string {
  if (mode === 'light') return 'light'
  if (mode === 'dark') return darkTheme
  return systemPrefersDark() ? darkTheme : 'light'
}

// ponytail: plain local-clock buckets, not tied to real prayer times — zero
// network dependency, so identity is correct on the very first paint, offline
// included. Revisit if "feels off by an hour near dawn/dusk" complaints come in.
function timeOfDayIdentity(now: Date): Exclude<Identity, 'auto'> {
  const h = now.getHours()
  if (h >= 5 && h < 12) return 'manuscript'
  if (h >= 12 && h < 18) return 'muqarnas'
  return 'nightVigil'
}

/** Resolve 'auto' to whichever identity fits the current local time. */
export function resolveIdentity(identity: Identity, now = new Date()): Exclude<Identity, 'auto'> {
  return identity === 'auto' ? timeOfDayIdentity(now) : identity
}

function setThemeColor(color: string) {
  // iOS Safari ignores in-place `content` mutations on the theme-color meta until
  // a reload — leaving the status-bar / safe-area tint ("padding") stale after a
  // theme switch. Removing every theme-color node and appending a fresh one
  // forces Safari to re-evaluate it immediately.
  document.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove())
  const meta = document.createElement('meta')
  meta.setAttribute('name', 'theme-color')
  meta.setAttribute('content', color)
  document.head.appendChild(meta)
}

function apply(theme: string, accent: string, identity: Exclude<Identity, 'auto'>) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.accent = accent
  root.dataset.identity = identity
  setThemeColor(IDENTITY_THEME_COLOR[identity] ?? THEME_COLOR[theme] ?? THEME_COLOR.midnight)
}

/**
 * Applies theme + accent + identity + language direction to <html>, and — in
 * System mode — live-follows the device's prefers-color-scheme via a
 * matchMedia listener. Identity fully overrides theme/accent's colors (see
 * globals.css) while active — which, with the default 'auto', is always.
 */
export function useApplyTheme() {
  const themeMode = useSettingsStore((s) => s.themeMode)
  const darkTheme = useSettingsStore((s) => s.darkTheme)
  const accent = useSettingsStore((s) => s.accent)
  const language = useSettingsStore((s) => s.language)
  const identitySetting = useSettingsStore((s) => s.identity)

  useEffect(() => {
    const identity = resolveIdentity(identitySetting)
    apply(resolveTheme(themeMode, darkTheme), accent, identity)
    if (themeMode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => apply(resolveTheme('system', darkTheme), accent, resolveIdentity(identitySetting))
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [themeMode, darkTheme, accent, identitySetting])

  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])
}

/**
 * In 'auto' mode, checks whether the time-of-day bucket has moved on since the
 * page loaded. If so: reload when it's safe (nothing playing) so Safari gets a
 * clean navigation to recompute safe-area/viewport metrics instead of a live
 * DOM swap; if audio is playing, apply live instead so playback is never cut.
 * Checked on tab-return and on a slow interval — never worth polling hard for.
 */
export function useAutoIdentityRefresh(): void {
  const identitySetting = useSettingsStore((s) => s.identity)
  const appliedAt = useRef(resolveIdentity(identitySetting))

  useEffect(() => {
    if (identitySetting !== 'auto') return

    const check = () => {
      const next = resolveIdentity('auto')
      if (next === appliedAt.current) return
      const { isPlaying, currentSurah } = usePlayerStore.getState()
      if (isPlaying || currentSurah) {
        document.documentElement.dataset.identity = next
        appliedAt.current = next
      } else {
        window.location.reload()
      }
    }

    const onVisible = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', onVisible)
    const id = window.setInterval(check, 15 * 60_000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.clearInterval(id)
    }
  }, [identitySetting])
}
