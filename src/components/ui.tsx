import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { create } from 'zustand'
import { reciterColours } from '@/data/covers'
import { hasPortrait } from '@/data/portraits'
import type { Reciter } from '@/lib/reciters'
import { useLang } from '@/lib/router'
import { SegmentControl, SwitchControl } from './controls'

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { t } = useLang()

  // A layout effect closes the dialog before React removes it, which is what
  // returns keyboard focus to the button that opened it.
  useLayoutEffect(() => {
    const el = ref.current!
    el.showModal()
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = overflow
      el.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex items-center justify-between gap-4 pe-2 ps-5 pt-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        <button className="icon-btn" onClick={onClose} aria-label={t('close')}>
          <X size={20} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">{children}</div>
    </dialog>
  )
}

interface Option<T> {
  value: T
  label: string
  disabled?: boolean
}

/** One choice from two to four short ones. */
export function Segment<T extends string | number>(props: {
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  hideLabel?: boolean
}) {
  return (
    <Field label={props.label} hideLabel={props.hideLabel}>
      <SegmentControl
        label={props.label}
        items={props.options.map((o) => ({ value: String(o.value), label: o.label }))}
        value={String(props.value)}
        onChange={(i) => props.onChange(props.options[i].value)}
      />
    </Field>
  )
}

export function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4 text-[0.9375rem] font-medium">
      <span aria-hidden>{label}</span>
      <span dir="ltr">
        <SwitchControl label={label} on={on} onChange={onChange} />
      </span>
    </div>
  )
}

/** One choice from several. Real radio buttons, so arrow keys work. */
export function Choices<T extends string | number>(props: {
  name: string
  label: string
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  hideLabel?: boolean
}) {
  const id = `${props.name}-label`
  return (
    <Field id={id} label={props.label} hideLabel={props.hideLabel}>
      <div role="radiogroup" aria-labelledby={id} className="choices">
        {props.options.map((o) => (
          <label key={o.value} className="choice">
            <input
              type="radio"
              className="sr-only"
              name={props.name}
              checked={o.value === props.value}
              disabled={o.disabled}
              onChange={() => props.onChange(o.value)}
            />
            {o.label}
          </label>
        ))}
      </div>
    </Field>
  )
}

/** A label and its control: stacked in dialogs, side by side in Settings. */
export function Field({ id, label, hideLabel, children }: { id?: string; label: string; hideLabel?: boolean; children: ReactNode }) {
  return (
    <div className="setting">
      <p id={id} className={hideLabel ? 'sr-only' : 'mb-2.5 text-[0.9375rem] font-medium'}>
        {label}
      </p>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

/** Keeps names like "Al-Sudais" in one piece when they wrap. */
export const Name = ({ children }: { children: string }) =>
  children.split(' ').map((word, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="whitespace-nowrap">{word}</span>
    </Fragment>
  ))

const SIZES = { sm: 'h-11 w-11', md: 'h-20 w-20 sm:h-24 sm:w-24', lg: 'h-32 w-32 sm:h-44 sm:w-44' }

/** A photo where there is one, otherwise the reciter's name as a picture. */
export function Portrait({ reciter, size = 'sm' }: { reciter: Reciter; size?: keyof typeof SIZES }) {
  const [broken, setBroken] = useState(0)
  if (hasPortrait(reciter.id) && broken !== reciter.id) {
    return (
      <img
        src={`/reciters/${reciter.id}.webp`}
        alt=""
        width={320}
        height={320}
        loading="lazy"
        decoding="async"
        data-portrait="photo"
        onError={() => setBroken(reciter.id)}
        className={`${SIZES[size]} shrink-0 rounded-full bg-raised object-cover`}
      />
    )
  }
  const name = reciter.name.ar.split(/\s+/).pop()!
  return (
    <span
      aria-hidden
      data-portrait="name"
      className={`${SIZES[size]} ${reciterColours(reciter.id)} swatch flex shrink-0 items-center justify-center overflow-hidden rounded-full [container-type:inline-size]`}
      style={{ '--turn': `${(reciter.id * 47) % 360}deg` } as CSSProperties}
    >
      <span lang="ar" className="-translate-y-[0.12em] whitespace-nowrap font-quran leading-none" style={{ fontSize: `${Math.min(36, 150 / name.length)}cqi` }}>
        {name}
      </span>
    </span>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4">
      <h2 className="text-xl font-semibold sm:text-2xl">{children}</h2>
      {action}
    </div>
  )
}

export function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-md bg-raised p-5 text-[0.9375rem] leading-relaxed text-soft">
      <p>{children}</p>
      {action}
    </div>
  )
}

const useMessage = create<{ text: string; id: number }>(() => ({ text: '', id: 0 }))
export const say = (text: string) => useMessage.setState((s) => ({ text, id: s.id + 1 }))

/** Short confirmations, read out by screen readers. */
export function Messages() {
  const { text, id } = useMessage()
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (!id) return
    setShown(true)
    const timer = setTimeout(() => setShown(false), 5000)
    return () => clearTimeout(timer)
  }, [id])
  return (
    <div role="status" className="pointer-events-none mb-3 flex justify-center px-4">
      {shown && <p className="rounded-md bg-ink px-4 py-3 text-sm text-page">{text}</p>}
    </div>
  )
}
