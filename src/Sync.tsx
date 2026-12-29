import { useState, type ChangeEvent, type FormEvent } from 'react'
import { today } from './dates'
import { unlock, useLive, type LiveState } from './live'
import type { Trip } from './model'
import { mergeIn } from './store'
import { readTrip, writeTrip } from './sync'
import { Field, formValues, Ground, Modal, toast } from './ui'

const LABEL: Record<LiveState, string> = {
  local: 'Local only', locked: 'Locked', connecting: 'Connecting', saving: 'Saving', saved: 'Saved', offline: 'Offline',
}

/** Shows that saving works. Tapping it opens the backup options. */
export function SaveStatus({ trip }: { trip: Trip }) {
  const { state, error } = useLive()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" className="status" data-state={state} onClick={() => setOpen(true)}>{LABEL[state]}</button>
      {open && <StatusDialog trip={trip} state={state} error={error} onClose={() => setOpen(false)} />}
    </>
  )
}

function StatusDialog({ trip, state, error, onClose }: { trip: Trip; state: LiveState; error: string; onClose: () => void }) {
  const [problem, setProblem] = useState('')

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(writeTrip(trip))], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: `sa27-backup-${today()}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function restoreFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      mergeIn(readTrip(JSON.parse(await file.text())))
      toast('Backup merged.')
      onClose()
    } catch {
      setProblem('This file is not a readable SA27 backup.')
    }
  }

  return (
    <Modal title={LABEL[state]} onClose={onClose}>
      <p>
        {state === 'offline' ? `${error} Your changes are safe on this device and will be sent automatically.`
          : state === 'local' ? 'The development server has no shared database, so changes stay in this browser.'
          : 'Every change is shared automatically. Other devices show it within about 15 seconds.'}
      </p>
      <h3>Backup</h3>
      <p className="hint">Restoring a file merges it in. The latest edit of each item wins.</p>
      {problem && <p className="error" role="alert">{problem}</p>}
      <footer className="start">
        <button type="button" onClick={download}>Download backup</button>
        <label className="button">
          Restore from file
          <input type="file" accept="application/json,.json" className="sr" onChange={restoreFile} />
        </label>
      </footer>
    </Modal>
  )
}

/** Asked once per device. */
export function CodeScreen() {
  const { state, error } = useLive()
  const busy = state === 'connecting'
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    unlock(formValues(e.currentTarget).code!)
  }
  return (
    <main className="setup">
      <Ground />
      <h1>Two people. One World Cup.</h1>
      <p>Enter your trip code to open the board. This device will remember it.</p>
      <form className="lane code-form" onSubmit={submit}>
        <Field label="Trip code">
          <input name="code" type="password" required autoComplete="current-password" autoCapitalize="none" />
        </Field>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Opening' : 'Open the board'}</button>
      </form>
    </main>
  )
}
