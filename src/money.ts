import { live, type PersonId, type Trip } from './model'

export function standing(trip: Trip, person: PersonId) {
  const total = { add: 0, out: 0, trip: 0 }
  for (const e of live(trip.entries)) if (e.person === person) total[e.kind] += e.amount
  const budget = trip.people[person]!.budget
  // Paying for the trip empties the pocket but still counts towards the budget.
  const covered = total.add - total.out
  return {
    budget,
    covered,
    paid: total.trip,
    inHand: covered - total.trip,
    need: Math.max(0, budget - covered),
  }
}

export const inr = (n: number) => `${n < 0 ? '−' : ''}₹${Math.abs(n).toLocaleString('en-IN')}`

/** Reads "1,25,000", "₹5000" or "1.2 lakh". Returns null unless it is a whole, positive amount. */
export function parseAmount(text: string): number | null {
  const m = /^(\d+(?:\.\d+)?)(k|l|lakh|lakhs)?$/.exec(text.toLowerCase().replace(/[₹,\s]/g, ''))
  if (!m) return null
  const unit = m[2] === 'k' ? 1_000 : m[2] ? 100_000 : 1
  const n = Math.round(Number(m[1]) * unit)
  return n > 0 && n <= MAX_AMOUNT ? n : null
}
export const MAX_AMOUNT = 100_000_000
