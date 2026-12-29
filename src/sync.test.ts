import { expect, test } from 'vitest'
import { daysUntil, departure, weekday } from './dates'
import type { Entry, Trip } from './model'
import { parseAmount, standing } from './money'
import { INDIA_MATCHES, seed } from './seed'
import { fromHash, merge, readTrip, toLink, writeTrip } from './sync'

const entry = (id: string, kind: Entry['kind'], amount: number, updatedAt = 1): Entry => ({
  id, kind, amount, updatedAt, person: 'a', note: '', date: '2027-01-01',
})
const withEntries = (...list: Entry[]): Trip => ({
  ...seed(), entries: Object.fromEntries(list.map((e) => [e.id, e])),
})

test('trip payments leave the pocket but still cover the budget', () => {
  const s = standing(withEntries(entry('1', 'add', 80_000), entry('2', 'out', 5_000), entry('3', 'trip', 60_000)), 'a')
  expect(s).toEqual({ budget: 175_000, covered: 75_000, paid: 60_000, inHand: 15_000, need: 100_000 })
})

test('deleted entries do not count', () => {
  expect(standing(withEntries({ ...entry('1', 'add', 500), deleted: true }), 'a').inHand).toBe(0)
})

test('amounts parse the way people type them', () => {
  expect(['1,25,000', '₹5000', '1.2 lakh', '15k'].map(parseAmount)).toEqual([125_000, 5_000, 120_000, 15_000])
  expect(['', '0', '-5', 'abc', '1e9', '99999999999'].map(parseAmount)).toEqual(Array(6).fill(null))
})

test('merge keeps edits from both phones and gives the same result either way', () => {
  const mine = withEntries(entry('shared', 'add', 100, 5), entry('mine', 'add', 1))
  const theirs = withEntries({ ...entry('shared', 'add', 100, 9), deleted: true }, entry('theirs', 'add', 2))
  const merged = merge(mine, theirs)
  expect(Object.keys(merged.entries).sort()).toEqual(['mine', 'shared', 'theirs'])
  expect(merged.entries.shared!.deleted).toBe(true)
  expect(merge(theirs, mine)).toEqual(merged)
  expect(merge(merged, theirs)).toEqual(merged)
})

test('merge settles exact ties the same way on both phones', () => {
  const x = withEntries(entry('1', 'add', 100, 5))
  const y = withEntries(entry('1', 'add', 200, 5))
  expect(merge(x, y)).toEqual(merge(y, x))
})

test('a link carries the whole trip', async () => {
  const trip = withEntries({ ...entry('1', 'add', 100), note: 'पगार ₹ 🏏' })
  const link = await toLink(trip, 'https://example.com/app/#/money')
  expect(await fromHash(new URL(link).hash)).toEqual(trip)
})

test('damaged links and bad records are refused', async () => {
  const link = new URL(await toLink(withEntries(entry('1', 'add', 100)), 'https://example.com/'))
  await expect(fromHash(link.hash.slice(0, -20))).rejects.toThrow(/damaged/)
  const bad = (e: object) => ({ ...writeTrip(seed()), entries: [{ ...entry('1', 'add', 1), ...e }] })
  for (const e of [{ amount: -5 }, { amount: '5' }, { person: 'c' }, { id: '__proto__' }, { date: '2027-99-01' }]) {
    expect(() => readTrip(bad(e))).toThrow()
  }
  expect(() => readTrip(null)).toThrow()
})

test('starter data agrees with the budget and the fixture list', () => {
  const trip = seed()
  expect(Object.values(trip.costs).reduce((n, c) => n + c.amount, 0)).toBe(trip.people.a!.budget)
  expect(INDIA_MATCHES.map((m) => weekday(m.date))).toEqual(['Thu', 'Sun', 'Thu', 'Sun', 'Sun'])
  for (const s of Object.values(trip.stops).filter((s) => s.kind === 'match')) {
    const m = INDIA_MATCHES.find((m) => m.date === s.date)!
    expect([s.title, s.place]).toEqual([`India v ${m.opponent}`, `${m.venue}, ${m.city}`])
  }
  expect(departure(trip)).toBe('2027-10-05')
  expect(daysUntil('2027-10-05', '2026-12-29')).toBe(280)
})
