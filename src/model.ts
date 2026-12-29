export type PersonId = 'a' | 'b'
export const PERSON_IDS: PersonId[] = ['a', 'b']

/** Every record carries its own edit time, so two devices can merge record by record. */
interface Rec {
  id: string
  updatedAt: number
  /** Deleted records stay as markers. Otherwise a merge would bring them back. */
  deleted?: boolean
}

export interface Person extends Rec {
  id: PersonId
  name: string
  /** Whole rupees, like every amount in the app. */
  budget: number
}

/** add: saved more. out: took money back out. trip: paid for something on the trip. */
export type EntryKind = 'add' | 'out' | 'trip'

export interface Entry extends Rec {
  person: PersonId
  kind: EntryKind
  amount: number
  note: string
  date: string
  /** Cost id. Only set on trip payments. */
  cost?: string
}

/** One owner per task. A job both must do is two tasks, so ticks never collide in a merge. */
export interface Task extends Rec {
  person: PersonId
  title: string
  note: string
  due: string
  done: boolean
}

export const STOP_KINDS = ['match', 'travel', 'stay', 'explore'] as const
export type StopKind = (typeof STOP_KINDS)[number]

export interface Stop extends Rec {
  date: string
  time: string
  kind: StopKind
  title: string
  place: string
  note: string
  booked: boolean
}

/** Planned cost per person. */
export interface Cost extends Rec {
  label: string
  amount: number
}

export interface Trip {
  people: Record<string, Person>
  entries: Record<string, Entry>
  tasks: Record<string, Task>
  stops: Record<string, Stop>
  costs: Record<string, Cost>
}
export type CollectionName = keyof Trip
export const COLLECTIONS: CollectionName[] = ['people', 'entries', 'tasks', 'stops', 'costs']

export const live = <T extends Rec>(records: Record<string, T>): T[] =>
  Object.values(records).filter((r) => !r.deleted)
