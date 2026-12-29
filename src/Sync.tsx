import { useEffect, useState, type ChangeEvent } from 'react'
import { today } from './dates'
import type { Trip } from './model'
import { getTrip, mergeIn } from './store'
import { countChanges, fromHash, isSyncHash, merge, readTrip, toLink, writeTrip } from './sync'
import { Field, Modal, toast } from './ui'

const problem = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong.')

export function SyncDialog({ trip, onClose, onIncoming }: {
  trip: Trip; onClose: () => void; onIncoming: (trip: Trip) => void
}) {
  const [link, setLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let current = true
    toLink(trip, location.href).then(
      (url) => current && setLink(url),
      (e) => current && setError(problem(e)),
    )
    return () => { current = false }
  }, [trip])

  async function send() {
    try {
      if (navigator.share) await navigator.share({ title: 'SA27 trip', url: link })
      else {
        await navigator.clipboard.writeText(link)
        setCopied(true)
      }
    } catch (e) {
      // Closing the share sheet is a choice, not a failure.
      if (e instanceof DOMException && e.name === 'AbortError') return
      setError('Could not share from here. Copy the link below instead.')
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(writeTrip(trip))], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: `sa27-backup-${today()}.json` }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function restoreFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      let raw: unknown
      try { raw = JSON.parse(await file.text()) } catch { throw new Error('This file is not an SA27 backup.') }
      onIncoming(readTrip(raw))
    } catch (err) {
      setError(problem(err))
    }
  }

  return (
    <Modal title="Sync both phones" onClose={onClose}>
      <p>
        Each phone keeps its own copy. Send this link after you make changes. Opening it merges both copies,
        and the latest edit of each item wins.
      </p>
      <button type="button" className="primary" disabled={!link} onClick={send}>{copied ? 'Link copied' : 'Send sync link'}</button>
      <Field label="Or copy it yourself">
        <input readOnly value={link} onFocus={(e) => e.target.select()} />
      </Field>
      <p className="hint">The link contains your savings and plans. Send it only to each other.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <h3>Backup</h3>
      <p className="hint">Clearing browser data erases this phone's copy. Keep a file somewhere safe.</p>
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

/** Watches for a sync link in the address bar, now or later. */
export function useIncoming() {
  const [incoming, setIncoming] = useState<Trip | null>(null)
  useEffect(() => {
    async function check() {
      const { hash } = location
      if (!isSyncHash(hash)) return
      // Clear the address first, so a reload does not ask again and money data leaves the history.
      history.replaceState(null, '', '#/')
      window.dispatchEvent(new HashChangeEvent('hashchange'))
      try {
        setIncoming(await fromHash(hash))
      } catch (e) {
        toast(problem(e))
      }
    }
    check()
    window.addEventListener('hashchange', check)
    return () => window.removeEventListener('hashchange', check)
  }, [])
  return [incoming, setIncoming] as const
}

export function IncomingDialog({ incoming, onClose }: { incoming: Trip; onClose: () => void }) {
  const mine = getTrip()
  const changes = countChanges(mine, merge(mine, incoming))
  const names = [incoming.people.a!.name, incoming.people.b!.name].filter(Boolean).join(' and ')
  return (
    <Modal title="Trip update" onClose={onClose}>
      <p>
        {changes === 0
          ? 'This phone already has everything in that update.'
          : `${changes} ${changes === 1 ? 'item' : 'items'} will change in the trip${names && ` for ${names}`}. Newer edits on this phone stay.`}
      </p>
      <footer>
        {changes > 0 && <button type="button" className="quiet" onClick={onClose}>Ignore</button>}
        <button
          type="button" className="primary"
          onClick={() => {
            if (changes > 0) { mergeIn(incoming); toast('Trip updated.') }
            onClose()
          }}
        >{changes > 0 ? 'Merge update' : 'OK'}</button>
      </footer>
    </Modal>
  )
}
