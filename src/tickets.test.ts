import { expect, test } from 'vitest'
import { alertFor, readTicketNews, toNews } from './tickets'

const now = Date.parse('2027-01-10T06:00:00Z')
const results = [{ title: 'ICC', url: 'https://www.icc-cricket.com/x' }]
const news = (a: object, at = now) => toNews({ status: 'waiting', summary: 'News.', source: 1, ...a }, results, at)

test('claims need a real source and a usable date', () => {
  expect(news({ status: 'dated', date: '2027-01-20' })).toMatchObject({ status: 'dated', date: '2027-01-20', source: results[0] })
  expect(news({ status: 'open', source: 9 })).toMatchObject({ status: 'waiting', source: null })
  for (const date of [null, 'early 2027', '2027-01-09']) expect(news({ status: 'dated', date }).status).toBe('waiting')
  expect(() => news({ summary: '' })).toThrow()
})

test('each announcement notifies once, with a reminder the day before', () => {
  expect(alertFor(news({}), {}).title).toBeNull()
  const first = alertFor(news({ status: 'dated', date: '2027-01-20' }), {})
  expect(first.title).toContain('2027-01-20')
  const later = Date.parse('2027-01-12T06:00:00Z')
  expect(alertFor(news({ status: 'dated', date: '2027-01-20' }, later), first.alerted).title).toBeNull()
  const eve = Date.parse('2027-01-19T06:00:00Z')
  const reminder = alertFor(news({ status: 'dated', date: '2027-01-20' }, eve), first.alerted)
  expect(reminder.title).toContain('within a day')
  const open = alertFor(news({ status: 'open' }, eve), reminder.alerted)
  expect(open.title).toContain('open')
  expect(alertFor(news({ status: 'open' }, eve + 1), open.alerted).title).toBeNull()
})

test('malformed news is refused', () => {
  const good = { ...news({}), alerted: {} }
  expect(readTicketNews(good)).toEqual(good)
  for (const bad of [null, {}, { ...good, status: 'x' }, { ...good, source: { title: 'x', url: 'javascript:alert(1)' } }]) {
    expect(readTicketNews(bad)).toBeNull()
  }
})
