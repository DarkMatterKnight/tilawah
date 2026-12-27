import { Eye, EyeOff, Minus, Play, Plus, Share2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { getSurah } from '@/data/surahs'
import { num } from '@/lib/i18n'
import { findNarration } from '@/lib/reciters'
import { planPath } from '@/lib/plan'
import { href, useLang } from '@/lib/router'
import * as player from '@/player/engine'
import { usePlayer, type Plan } from '@/player/engine'
import { getTimings } from '@/player/timings'
import { planFor, savePlan, toggleHideText, useMemorise } from '@/state/memorise'
import { NumberControl } from './controls'
import { surahName } from './rows'
import { shareLink } from './ShareDialog'
import { Dialog, Switch } from './ui'

interface Props {
  surah: number
  narrationId: number
  /** Opened from a verse: begin there. */
  from?: number
  onReciter: () => void
  onClose: () => void
}

export function MemoriseDialog({ surah, narrationId, from, onReciter, onClose }: Props) {
  const { lang, t } = useLang()
  const s = getSurah(surah)!
  const last = s.ayahCount
  const hideText = useMemorise((m) => m.hideText)
  const [plan, setPlan] = useState<Plan>(() => {
    const saved = planFor(surah)
    if (!from) return saved
    const length = saved.to - saved.from
    return { ...saved, from, to: Math.min(last, from + length) }
  })
  const [possible, setPossible] = useState(true)
  useEffect(() => {
    let gone = false
    const narration = findNarration(narrationId)?.narration
    if (narration) void getTimings(narration, surah).then((times) => !gone && setPossible(times !== null))
    return () => void (gone = true)
  }, [narrationId, surah])

  const change = (patch: Partial<Plan>) => setPlan((p) => ({ ...p, ...patch }))
  const sendPlan = () =>
    shareLink(location.origin + href(planPath(surah, { plan, narrationId, hideText }), lang), t('memoriseSurah', { name: surahName(s, lang) }), t('linkCopied'))
  const start = () => {
    savePlan(surah, plan)
    player.memorise(narrationId, surah, plan)
    onClose()
  }

  return (
    <Dialog title={t('memoriseSurah', { name: surahName(s, lang) })} onClose={onClose}>
      {possible ? (
        <div className="grid gap-6">
          <PlanFields last={last} plan={plan} onChange={change} hideText={hideText} onHideText={toggleHideText} />
          <button className="btn-action min-h-12" onClick={start}>
            <Play size={18} fill="currentColor" />
            {t('start')}
          </button>
          <button className="btn-quiet min-h-12" onClick={() => void sendPlan()}>
            <Share2 size={18} />
            {t('sendPlan')}
          </button>
        </div>
      ) : (
        <div className="grid justify-items-start gap-5">
          <p className="leading-relaxed">{t('noRepeat')}</p>
          <button className="btn-action" onClick={onReciter}>
            {t('chooseReciter')}
          </button>
        </div>
      )}
    </Dialog>
  )
}

interface FieldsProps {
  last: number
  plan: Plan
  onChange: (patch: Partial<Plan>) => void
  hideText: boolean
  onHideText: () => void
}

/** Which verses, how often, and how. */
export function PlanFields({ last, plan, onChange, hideText, onHideText }: FieldsProps) {
  const { t } = useLang()
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <Stepper label={t('fromVerseLabel')} value={plan.from} min={1} max={last} onChange={(v) => onChange({ from: v, to: Math.max(v, plan.to) })} />
        <Stepper label={t('toVerseLabel')} value={plan.to} min={1} max={last} onChange={(v) => onChange({ to: v, from: Math.min(v, plan.from) })} />
      </div>
      <div className="grid gap-2">
        <Stepper label={t('eachTimes')} value={plan.each} min={1} max={20} onChange={(each) => onChange({ each })} />
        {plan.rounds > 0 && <Stepper label={t('roundTimes')} value={plan.rounds} min={1} max={20} onChange={(rounds) => onChange({ rounds })} />}
      </div>
      <div className="grid gap-1">
        <Switch label={t('untilStop')} on={plan.rounds === 0} onChange={() => onChange({ rounds: plan.rounds ? 0 : 1 })} />
        <Switch label={t('myTurn')} on={plan.turn} onChange={() => onChange({ turn: !plan.turn })} />
        <Switch label={t('hideText')} on={hideText} onChange={onHideText} />
      </div>
    </div>
  )
}

/** Tap for one, drag for many, or type the number. */
function Stepper(p: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const { lang, t } = useLang()
  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* On the narrowest screens the name inside the control is cut short. */}
      <span aria-hidden className="w-full text-sm font-medium min-[380px]:hidden">
        {p.label}
      </span>
      <button className="icon-btn bg-raised" onClick={() => p.onChange(p.value - 1)} disabled={p.value <= p.min} aria-label={t('less', { name: p.label })}>
        <Minus size={18} />
      </button>
      <div className="min-w-0 flex-1 overflow-hidden rounded-xl">
        <NumberControl {...p} digits={(text) => num(text, lang)} />
      </div>
      <button className="icon-btn bg-raised" onClick={() => p.onChange(p.value + 1)} disabled={p.value >= p.max} aria-label={t('more', { name: p.label })}>
        <Plus size={18} />
      </button>
    </div>
  )
}

/** Where you are in the plan, with a way to hide the text and to stop. */
export function MemoriseStatus({ onCover }: { onCover?: boolean }) {
  const { t } = useLang()
  const loop = usePlayer((s) => s.loop)
  const hideText = useMemorise((m) => m.hideText)
  if (!loop) return null
  const icon = onCover ? 'on-cover-icon' : 'icon-btn'
  return (
    <div className="flex items-center gap-1" data-loop={`${loop.ayah}.${loop.heard + 1}.${loop.round + 1}${loop.yours ? '.yours' : ''}`}>
      <p className="me-auto flex min-w-0 flex-wrap gap-x-3 text-sm">
        <span className="font-medium">{loop.yours ? t('yourTurn') : t('loopVerse', { n: loop.ayah })}</span>
        {loop.each > 1 && <span>{t('loopTimes', { a: loop.heard + 1, b: loop.each })}</span>}
        {loop.rounds !== 1 && (
          <span>{loop.rounds ? t('loopRound', { a: loop.round + 1, b: loop.rounds }) : t('loopRoundOpen', { a: loop.round + 1 })}</span>
        )}
      </p>
      <button className={icon} onClick={toggleHideText} aria-pressed={hideText} aria-label={t(hideText ? 'showText' : 'hideTextShort')}>
        {hideText ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
      <button className={`${icon} -me-2`} onClick={player.stopMemorising} aria-label={t('stopMemorising')}>
        <X size={20} />
      </button>
    </div>
  )
}
