import { RotateCcw } from 'lucide-react'
import { useKhatamStore, TOTAL_SURAHS } from '@/store/khatamStore'
import { useT } from '@/i18n'

const RADIUS = 26
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Compact ring showing progress through a full Quran listen-through (khatam). */
export function KhatamProgress() {
  const completed = useKhatamStore((s) => s.completed)
  const khatamCount = useKhatamStore((s) => s.khatamCount)
  const reset = useKhatamStore((s) => s.reset)
  const t = useT()

  if (completed.length === 0 && khatamCount === 0) return null

  const pct = completed.length / TOTAL_SURAHS
  const offset = CIRCUMFERENCE * (1 - pct)

  return (
    <div className="mt-6 flex w-full max-w-md items-center gap-4 rounded-card bg-gradient-card p-4 shadow-card">
      <svg width="60" height="60" viewBox="0 0 64 64" className="-rotate-90 shrink-0">
        <circle cx="32" cy="32" r={RADIUS} fill="none" strokeWidth="6" className="stroke-border-subtle" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-gold transition-[stroke-dashoffset] duration-500"
          style={{ strokeDasharray: CIRCUMFERENCE, strokeDashoffset: offset }}
        />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-text-primary">{t('khatam.title')}</p>
        <p className="mt-0.5 truncate text-xs text-text-secondary">
          {t('khatam.subtitle', { done: completed.length })}
          {khatamCount > 0 && ` · ${t('khatam.lifetimeCount', { n: khatamCount })}`}
        </p>
      </div>
      {completed.length > 0 && (
        <button
          onClick={() => window.confirm(t('khatam.resetConfirm')) && reset()}
          aria-label={t('khatam.reset')}
          className="shrink-0 rounded-full p-2 text-text-muted transition-colors hover:text-text-primary"
        >
          <RotateCcw size={15} />
        </button>
      )}
    </div>
  )
}
