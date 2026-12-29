import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import type { CollectionName, PersonId, Trip } from './model'
import { inr } from './money'
import { remove, restore } from './store'

/** A figure on hanging scoreboard plates. Screen readers get the plain number. */
export function Plates({ value, unit }: { value: number; unit?: string }) {
  return (
    <span className="plates" role="img" aria-label={`${value.toLocaleString('en-IN')} ${unit ?? 'rupees'}`}>
      {[...Math.abs(value).toLocaleString('en-IN')].map((c, i) =>
        c === ',' ? <i key={i} aria-hidden="true" /> : <b key={i} aria-hidden="true">{c}</b>,
      )}
    </span>
  )
}

export function Meter({ person, value, max, label }: { person: PersonId; value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 100
  return (
    <div className="meter" data-person={person} role="img" aria-label={`${label}: ${inr(value)} of ${inr(max)}`}>
      <span style={{ width: `${percent}%` }} />
    </div>
  )
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" className="quiet" onClick={onClose}>Close</button>
      </header>
      {children}
    </dialog>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>
}

/** Reads a submitted form as trimmed strings. */
export const formValues = (form: HTMLFormElement): Record<string, string> =>
  Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]))

// ---- Toast: one message at a time, with an optional undo. ----

interface Message { text: string; undo?: () => void }
let message: Message | null = null
let timer = 0
const listeners = new Set<() => void>()

export function toast(text: string, undo?: () => void) {
  show({ text, undo })
  timer = window.setTimeout(() => show(null), undo ? 8000 : 4000)
}
function show(next: Message | null) {
  clearTimeout(timer)
  message = next
  listeners.forEach((l) => l())
}

export function removeWithUndo<K extends CollectionName>(name: K, record: Trip[K][string], text: string) {
  remove(name, record)
  toast(text, () => restore(name, record))
}

export function Toast() {
  const current = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l) },
    () => message,
  )
  return (
    <div className="toast" role="status">
      {current && (
        <p>
          {current.text}
          {current.undo && (
            <button type="button" onClick={() => { current.undo?.(); show(null) }}>Undo</button>
          )}
        </p>
      )}
    </div>
  )
}
