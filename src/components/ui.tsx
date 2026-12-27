import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { create } from 'zustand'
import { PORTRAITS } from '@/data/portraits'
import type { Reciter } from '@/lib/reciters'
import { useLang } from '@/lib/router'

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

/** One choice from a few. Real radio buttons, so arrow keys work. */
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

const SIZES = { sm: 'h-11 w-11 text-sm', md: 'h-16 w-16 text-lg', lg: 'h-24 w-24 text-2xl sm:h-32 sm:w-32 sm:text-3xl' }

export function Portrait({ reciter, size = 'sm' }: { reciter: Reciter; size?: keyof typeof SIZES }) {
  const { lang } = useLang()
  if (PORTRAITS[reciter.id]) {
    return (
      <img
        src={`/reciters/${reciter.id}.webp`}
        alt=""
        width={112}
        height={112}
        loading="lazy"
        decoding="async"
        className={`${SIZES[size]} shrink-0 rounded-full bg-raised object-cover`}
      />
    )
  }
  const words = reciter.name[lang].replace(/(^|\s)(Al-|El-|ال)/g, '$1').split(/\s+/)
  const initials = lang === 'ar' ? words[0][0] : words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')
  return (
    <span aria-hidden className={`${SIZES[size]} flex shrink-0 items-center justify-center rounded-full bg-pressed font-medium text-soft`}>
      {initials}
    </span>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-4">
      <h2 className="text-xl font-semibold">{children}</h2>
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
