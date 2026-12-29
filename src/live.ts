import { useSyncExternalStore } from 'react'
import { seed } from './seed'
import { getTrip, mergeIn, subscribe } from './store'
import { countChanges, merge, readTrip, writeTrip } from './sync'

/** local: `npm run dev`, which has no server. locked: this device needs the trip code. */
export type LiveState = 'local' | 'locked' | 'connecting' | 'saving' | 'saved' | 'offline'

const CODE_KEY = 'sa27:code'
const POLL_MS = 15_000
const SAVE_DELAY_MS = 400

let code = localStorage.getItem(CODE_KEY)
let live: { state: LiveState; error: string } = {
  state: import.meta.env.DEV ? 'local' : code ? 'connecting' : 'locked', error: '',
}
const listeners = new Set<() => void>()
function set(state: LiveState, error = '') {
  if (state === live.state && error === live.error) return
  live = { state, error }
  listeners.forEach((l) => l())
}
export const useLive = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => live)

class Refused extends Error {}

async function call(method: 'GET' | 'PUT', body?: object) {
  const res = await fetch('./api/trip', {
    method, cache: 'no-store', signal: AbortSignal.timeout(12_000),
    headers: { Authorization: `Bearer ${encodeURIComponent(code!)}` },
    ...(body && { body: JSON.stringify(body) }),
  })
  if (res.status === 409) return null
  const data = await res.json()
  if (res.status === 401) throw new Refused(data.error)
  if (!res.ok) throw new Error(data.error)
  return data as { rev: number; trip: unknown }
}

/** Takes in the server's edits, then sends ours if it lacks any. */
async function exchange() {
  for (let attempt = 0; attempt < 5; attempt++) {
    const server = (await call('GET'))!
    const theirs = server.trip ? readTrip(server.trip) : seed()
    // Read ours back through the same checks, so both sides compare field for field.
    const mine = readTrip(writeTrip(getTrip()))
    const both = merge(mine, theirs)
    if (countChanges(mine, both) > 0) mergeIn(theirs)
    if (countChanges(theirs, both) === 0) return
    if (await call('PUT', { rev: server.rev, trip: writeTrip(both) })) return
  }
  throw new Error('The other phone keeps saving. Trying again soon.')
}

let running = false
let again = false
async function sync() {
  if (!code || live.state === 'local') return
  if (running) { again = true; return }
  running = true
  try {
    do {
      again = false
      await exchange()
    } while (again)
    localStorage.setItem(CODE_KEY, code)
    set('saved')
  } catch (error) {
    if (error instanceof Refused) {
      code = null
      localStorage.removeItem(CODE_KEY)
      set('locked', error.message)
    } else {
      console.error('Sync failed', error)
      // A code that has never worked stays on the code screen, with the reason.
      const known = localStorage.getItem(CODE_KEY) !== null
      const reason = error instanceof Error && error.name === 'Error' ? error.message : 'Could not reach the server.'
      if (!known) code = null
      set(known ? 'offline' : 'locked', reason)
    }
  } finally {
    running = false
  }
}

export function unlock(typed: string) {
  code = typed.trim()
  set('connecting')
  void sync()
}

let timer: ReturnType<typeof setTimeout> | undefined
subscribe(() => {
  if (!code || live.state === 'local') return
  // Changes that came from the server are already saved there.
  if (running) { again = true; return }
  if (live.state === 'saved') set('saving')
  clearTimeout(timer)
  timer = setTimeout(sync, SAVE_DELAY_MS)
})
setInterval(() => { if (!document.hidden) void sync() }, POLL_MS)
// Switching apps right after an edit should still save it.
document.addEventListener('visibilitychange', () => void sync())
window.addEventListener('online', () => void sync())
void sync()
