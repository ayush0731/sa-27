import {
  COLLECTIONS, STOP_KINDS, type CollectionName, type Trip,
} from './model'
import { MAX_AMOUNT } from './money'
import { seed } from './seed'

type AnyRec = { id: string; updatedAt: number; deleted?: boolean }
type Tables = Record<CollectionName, Record<string, AnyRec>>

// ---- Validation. Links and backup files come from outside, so nothing in them is trusted. ----

type Check = (v: unknown) => boolean
const text = (max: number): Check => (v) => typeof v === 'string' && v.length <= max
const oneOf = (...options: readonly string[]): Check => (v) => options.includes(v as string)
const bool: Check = (v) => typeof v === 'boolean'
const whole = (max: number): Check => (v) => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= max
const date: Check = (v) =>
  typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
const time: Check = (v) => v === '' || (typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v))
const id: Check = (v) => typeof v === 'string' && /^[a-z0-9-]{1,64}$/.test(v)
const optional = (check: Check): Check => (v) => v === undefined || check(v)

const base = { id, updatedAt: whole(Number.MAX_SAFE_INTEGER), deleted: optional(bool) }
const person = oneOf('a', 'b')
const SHAPES: Record<CollectionName, Record<string, Check>> = {
  people: { ...base, id: person, name: text(40), budget: whole(MAX_AMOUNT) },
  entries: {
    ...base, person, kind: oneOf('add', 'out', 'trip'), amount: whole(MAX_AMOUNT),
    note: text(200), date, cost: optional(id),
  },
  tasks: { ...base, person, title: text(200), note: text(1000), due: (v) => v === '' || date(v), done: bool },
  stops: {
    ...base, date, time, kind: oneOf(...STOP_KINDS), title: text(200), place: text(200),
    note: text(1000), booked: bool,
  },
  costs: { ...base, label: text(80), amount: whole(MAX_AMOUNT) },
}

/** Reads untrusted data into a full trip. Throws when any record is malformed. */
export function readTrip(raw: unknown): Trip {
  const input = (raw ?? {}) as Record<string, unknown>
  if (input.v !== 1) throw new Error('This is not an SA27 trip.')
  const tables = Object.fromEntries(
    COLLECTIONS.map((name) => {
      const list = input[name]
      if (!Array.isArray(list)) throw new Error(`Trip data is missing ${name}.`)
      const shape = Object.entries(SHAPES[name])
      return [name, Object.fromEntries(list.map((item: Record<string, unknown> | null) => {
        if (!item || typeof item !== 'object' || !shape.every(([key, ok]) => ok(item[key]))) {
          throw new Error(`Trip data has a damaged record in ${name}.`)
        }
        const clean = Object.fromEntries(
          shape.filter(([key]) => item[key] !== undefined).map(([key]) => [key, item[key]]),
        )
        return [clean.id, clean]
      }))]
    }),
  )
  return merge(seed(), tables as unknown as Trip)
}

/** Untouched starter records are left out. The reader already has them. */
export const writeTrip = (trip: Trip) => ({
  v: 1,
  ...Object.fromEntries(
    COLLECTIONS.map((name) => [name, Object.values(trip[name]).filter((r) => r.updatedAt > 0)]),
  ),
})

// ---- Merge ----

const wins = (a: AnyRec, b: AnyRec) =>
  // On an exact tie, compare content so both devices still pick the same winner.
  a.updatedAt !== b.updatedAt ? a.updatedAt > b.updatedAt : JSON.stringify(a) > JSON.stringify(b)

/** Keeps the latest edit of every record. The order of the two trips does not matter. */
export function merge(mine: Trip, theirs: Trip): Trip {
  const out = structuredClone(mine) as unknown as Tables
  for (const name of COLLECTIONS) {
    for (const rec of Object.values((theirs as unknown as Tables)[name])) {
      const current = out[name][rec.id]
      if (!current || wins(rec, current)) out[name][rec.id] = rec
    }
  }
  return out as unknown as Trip
}

export function countChanges(before: Trip, after: Trip): number {
  const a = before as unknown as Tables
  const b = after as unknown as Tables
  return COLLECTIONS.reduce(
    (sum, name) =>
      sum + Object.values(b[name]).filter((r) => JSON.stringify(r) !== JSON.stringify(a[name][r.id])).length,
    0,
  )
}

// ---- Share link. The trip sits after the #, which browsers never send to the server. ----

const PREFIX = '#sync='

const pipe = async (bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())

export async function toLink(trip: Trip, pageUrl: string): Promise<string> {
  const packed = await pipe(
    new TextEncoder().encode(JSON.stringify(writeTrip(trip))),
    new CompressionStream('deflate-raw'),
  )
  const b64 = btoa(Array.from(packed, (b) => String.fromCharCode(b)).join(''))
  const url = new URL(pageUrl)
  url.hash = PREFIX + b64.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  return url.href
}

export const isSyncHash = (hash: string) => hash.startsWith(PREFIX)

export async function fromHash(hash: string): Promise<Trip> {
  let raw: unknown
  try {
    const b64 = hash.slice(PREFIX.length).replaceAll('-', '+').replaceAll('_', '/')
    const packed = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
    raw = JSON.parse(new TextDecoder().decode(await pipe(packed, new DecompressionStream('deflate-raw'))))
  } catch {
    throw new Error('This link is cut off or damaged. Ask for a fresh one.')
  }
  return readTrip(raw)
}
