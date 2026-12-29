import { live, type Trip } from './model'

// Dates are plain YYYY-MM-DD strings. Parsing them as UTC keeps day maths free of time zones.
const DAY = 86_400_000
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

export function today(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

export const daysUntil = (iso: string, from = today()) => Math.round((utc(iso) - utc(from)) / DAY)

const format = (options: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' })
  return (iso: string) => f.format(utc(iso))
}
export const shortDate = format({ day: 'numeric', month: 'short' })
export const longDate = format({ weekday: 'long', day: 'numeric', month: 'long' })
export const weekday = format({ weekday: 'short' })

/** The first day of the itinerary, or the opening match when the itinerary is empty. */
export const departure = (trip: Trip) =>
  live(trip.stops).map((s) => s.date).sort()[0] ?? '2027-10-02'
