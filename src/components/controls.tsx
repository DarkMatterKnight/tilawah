import type { ComponentType } from 'react'
import { create } from 'zustand'
import type { RubberSegmentProps } from './reactbits/RubberSegment'
import type { ScrubFieldProps } from './reactbits/ScrubField'
import type { SquishSwitchProps } from './reactbits/SquishSwitch'

/**
 * The animated controls arrive after the page itself. Until then, and if they
 * never arrive, plain ones of the same size do the same job.
 */
interface Animated {
  Segment: ComponentType<RubberSegmentProps> | null
  Switch: ComponentType<SquishSwitchProps> | null
  Number: ComponentType<ScrubFieldProps> | null
}
const useAnimated = create<Animated>(() => ({ Segment: null, Switch: null, Number: null }))

let loading: Promise<void> | undefined
export const loadControls = () =>
  (loading ??= Promise.all([import('./reactbits/RubberSegment'), import('./reactbits/SquishSwitch'), import('./reactbits/ScrubField')]).then(
    ([segment, toggle, number]) => useAnimated.setState({ Segment: segment.default, Switch: toggle.default, Number: number.default }),
    () => {},
  ))

interface SegmentProps {
  label: string
  value: string
  items: { value: string; label: string }[]
  onChange: (index: number) => void
  className?: string
}

export function SegmentControl({ label, value, items, onChange, className = 'w-full sm:w-auto' }: SegmentProps) {
  const { Segment } = useAnimated()
  if (Segment) {
    return (
      <Segment
        aria-label={label}
        items={items}
        value={value}
        onChange={(_, i) => onChange(i)}
        size="lg"
        trackColor="var(--raised)"
        thumbColor="var(--ink)"
        textColor="var(--ink)"
        activeTextColor="var(--page)"
        radius={14}
        className={className}
      />
    )
  }
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`inline-grid h-11 auto-cols-[minmax(0,1fr)] grid-flow-col rounded-[14px] bg-raised p-[3px] align-middle ${className}`}
    >
      {items.map((item, i) => (
        <button
          key={item.value}
          type="button"
          role="radio"
          aria-checked={item.value === value}
          className="min-w-12 whitespace-nowrap rounded-[11px] px-[min(18px,max(6px,5vw-7px))] text-sm font-medium leading-none aria-checked:bg-ink aria-checked:text-page"
          onClick={() => onChange(i)}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

export function SwitchControl({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  const { Switch } = useAnimated()
  if (Switch) {
    return (
      <Switch
        ariaLabel={label}
        checked={on}
        onChange={onChange}
        width={56}
        height={32}
        radius={16}
        trackColor="var(--control)"
        trackOnColor="var(--accent)"
        thumbColor="var(--page)"
        thumbOnColor="var(--page)"
      />
    )
  }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onChange}
      className="flex h-8 w-14 items-center rounded-full bg-control p-1 aria-checked:justify-end aria-checked:bg-accent"
    >
      <span className="h-6 w-6 rounded-full bg-page" />
    </button>
  )
}

interface NumberProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  digits: (text: string) => string
}

export function NumberControl({ label, value, min, max, onChange, digits }: NumberProps) {
  const { Number: Scrub } = useAnimated()
  if (Scrub) {
    return (
      <Scrub
        label={label}
        suffix=""
        value={value}
        min={min}
        max={max}
        onChange={(v) => onChange(Math.round(v))}
        digits={digits}
        fineMultiplier={1}
        size="lg"
        showDelta={false}
        showFill={false}
        accent="var(--ink)"
        chipColor="var(--raised)"
        className="!w-full"
      />
    )
  }
  return (
    <label className="flex h-11 w-full items-center gap-2 rounded-md bg-raised px-3 text-[0.9375rem] font-medium">
      <span className="text-soft">{label}</span>
      <input
        type="number"
        className="w-full min-w-0 bg-transparent text-end tabular-nums"
        value={value}
        min={min}
        max={max}
        onChange={(e) => e.target.value && onChange(Math.min(max, Math.max(min, Math.round(e.target.valueAsNumber))))}
      />
    </label>
  )
}
