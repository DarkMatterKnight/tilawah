import { useSettingsStore } from '@/store/settingsStore'
import type { UILanguage } from '@/types'
import { en, type TranslationKey } from './en'
import { ar } from './ar'

const DICTS: Record<UILanguage, Record<TranslationKey, string>> = { en, ar }

export type Vars = Record<string, string | number>

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`))
}

export function translate(lang: UILanguage, key: TranslationKey, vars?: Vars): string {
  const str = DICTS[lang]?.[key] ?? en[key] ?? key
  return interpolate(str, vars)
}

export type TFunction = (key: TranslationKey, vars?: Vars) => string

/** Hook for components — re-renders when the language changes. */
export function useT(): TFunction {
  const lang = useSettingsStore((s) => s.language)
  return (key, vars) => translate(lang, key, vars)
}

/** Non-hook translator for stores / imperative call sites (toasts, etc.). */
export function tr(key: TranslationKey, vars?: Vars): string {
  return translate(useSettingsStore.getState().language, key, vars)
}

export { type TranslationKey }
