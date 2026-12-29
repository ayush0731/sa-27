import { useSyncExternalStore } from 'react'
import type { CollectionName, Trip } from './model'
import { seed } from './seed'
import { merge, readTrip, writeTrip } from './sync'

const KEY = 'sa27:trip'
const listeners = new Set<() => void>()
let saveFailed = false

function read(): Trip {
  const raw = localStorage.getItem(KEY)
  if (!raw) return seed()
  try {
    return readTrip(JSON.parse(raw))
  } catch (error) {
    // Keep the unreadable copy. The next save would otherwise destroy it.
    console.error('Saved trip could not be read', error)
    localStorage.setItem(`${KEY}:damaged-${Date.now()}`, raw)
    return seed()
  }
}

let trip = read()

function commit(next: Trip) {
  trip = next
  try {
    localStorage.setItem(KEY, JSON.stringify(writeTrip(trip)))
    saveFailed = false
  } catch (error) {
    console.error('Trip could not be saved', error)
    saveFailed = true
  }
  listeners.forEach((l) => l())
}

// Another tab saved. Take its copy so neither tab writes over the other.
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return
  trip = read()
  listeners.forEach((l) => l())
})

export const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}
export const useTrip = () => useSyncExternalStore(subscribe, () => trip)
export const useSaveFailed = () => useSyncExternalStore(subscribe, () => saveFailed)
export const getTrip = () => trip

export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')

/** Adds or replaces one record and stamps the edit time. */
export function put<K extends CollectionName>(name: K, record: Omit<Trip[K][string], 'updatedAt'>) {
  const previous = trip[name][record.id as string]?.updatedAt ?? 0
  // Always move forward, even when the other phone's clock ran ahead of this one.
  const updatedAt = Math.max(Date.now(), previous + 1)
  commit({ ...trip, [name]: { ...trip[name], [record.id as string]: { ...record, updatedAt } } })
}

export const remove = <K extends CollectionName>(name: K, record: Trip[K][string]) =>
  put(name, { ...record, deleted: true })
export const restore = <K extends CollectionName>(name: K, record: Trip[K][string]) =>
  put(name, { ...record, deleted: false })

export const mergeIn = (theirs: Trip) => commit(merge(trip, theirs))
