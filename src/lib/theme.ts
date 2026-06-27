import { useEffect } from 'react'
import { useSettingsStore, THEME_COLOR, type ThemeMode, type DarkTheme } from '@/store/settingsStore'

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** Resolve the concrete theme name to apply on <html data-theme>. */
export function resolveTheme(mode: ThemeMode, darkTheme: DarkTheme): string {
  if (mode === 'light') return 'light'
  if (mode === 'dark') return darkTheme
  return systemPrefersDark() ? darkTheme : 'light'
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

function apply(theme: string, accent: string) {
  const root = document.documentElement
  root.dataset.theme = theme
  root.dataset.accent = accent
  setThemeColor(THEME_COLOR[theme] ?? THEME_COLOR.midnight)
}

/**
 * Applies theme + accent + language direction to <html>, and — in System mode —
 * live-follows the device's prefers-color-scheme via a matchMedia listener.
 */
export function useApplyTheme() {
  const themeMode = useSettingsStore((s) => s.themeMode)
  const darkTheme = useSettingsStore((s) => s.darkTheme)
  const accent = useSettingsStore((s) => s.accent)
  const language = useSettingsStore((s) => s.language)

  // theme + accent (re-applies on change; follows the OS in system mode)
  useEffect(() => {
    apply(resolveTheme(themeMode, darkTheme), accent)
    if (themeMode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => apply(resolveTheme('system', darkTheme), accent)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [themeMode, darkTheme, accent])

  // language + direction
  useEffect(() => {
    const root = document.documentElement
    root.lang = language
    root.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])
}
