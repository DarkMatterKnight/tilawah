import { create } from 'zustand'
import type { RubberSegmentProps } from './reactbits/RubberSegment'
import type { SquishSwitchProps } from './reactbits/SquishSwitch'

/**
 * The animated controls arrive after the page itself. Until then, and if they
 * never arrive, plain ones of the same size do the same job.
 */
const useAnimated = create<{ Segment: React.ComponentType<RubberSegmentProps> | null; Switch: React.ComponentType<SquishSwitchProps> | null }>(
  () => ({ Segment: null, Switch: null }),
)

let loading: Promise<void> | undefined
export const loadControls = () =>
  (loading ??= Promise.all([import('./reactbits/RubberSegment'), import('./reactbits/SquishSwitch')]).then(
    ([segment, toggle]) => useAnimated.setState({ Segment: segment.default, Switch: toggle.default }),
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
