import type { Cost, Stop, StopKind, Trip } from './model'

// Seed records use fixed ids and updatedAt 0. Any edit beats them, and both devices agree on them.

/** ICC fixture list, checked 29 Dec 2026. All start 10:00 local, 1:30 pm IST. */
export const INDIA_MATCHES = [
  { date: '2027-10-07', opponent: 'Australia', venue: 'Newlands', city: 'Cape Town' },
  { date: '2027-10-10', opponent: 'Pakistan', venue: 'Wanderers', city: 'Johannesburg' },
  { date: '2027-10-14', opponent: 'Afghanistan', venue: 'SuperSport Park', city: 'Centurion' },
  { date: '2027-10-17', opponent: 'Qualifier A', venue: 'Mangaung Oval', city: 'Bloemfontein' },
  { date: '2027-10-24', opponent: 'Zimbabwe', venue: 'Mosi-oa-Tunya', city: 'Victoria Falls' },
]

const byId = <T extends { id: string }>(list: T[]): Record<string, T> =>
  Object.fromEntries(list.map((r) => [r.id, r]))

// Ids are permanent, because saved edits attach to them. Give a new stop a new id. Retired: stop-10, stop-11.
const stops: [id: string, date: string, time: string, kind: StopKind, title: string, place: string, note: string][] = [
  ['stop-0', '2027-10-02', '', 'travel', 'Fly from India', 'India to Cape Town', 'One stop on most routes.'],
  ['stop-1', '2027-10-03', '', 'stay', 'Check in and rest', 'Cape Town', 'Five nights.'],
  ['stop-4', '2027-10-04', '15:00', 'explore', 'Bo-Kaap and the V&A Waterfront', 'Cape Town', ''],
  ['stop-3', '2027-10-05', '08:00', 'explore', 'Table Mountain', 'Cape Town', 'Go early. The cableway closes in high wind.'],
  ['stop-5', '2027-10-06', '08:00', 'explore', 'Cape Point and Boulders Beach penguins', 'Cape Peninsula', 'Full day by car.'],
  ['stop-2', '2027-10-07', '10:00', 'match', 'India v Australia', 'Newlands, Cape Town', '1:30 pm IST.'],
  ['stop-6', '2027-10-08', '', 'travel', 'Fly to Johannesburg', 'Cape Town to Johannesburg', 'About two hours. Four nights in Johannesburg.'],
  ['stop-8', '2027-10-09', '10:00', 'explore', 'Soweto and the Apartheid Museum', 'Johannesburg', 'Check Saturday opening hours.'],
  ['stop-7', '2027-10-10', '10:00', 'match', 'India v Pakistan', 'Wanderers, Johannesburg', '1:30 pm IST.'],
  ['stop-9', '2027-10-11', '05:00', 'explore', 'Safari day at Pilanesberg', 'Pilanesberg National Park', 'Leave before sunrise.'],
  ['stop-12', '2027-10-12', '', 'travel', 'Fly home', 'Johannesburg to India', 'Most flights land on the 13th.'],
]

const costs: [id: string, label: string, amount: number][] = [
  ['flights', 'International flights', 75_000],
  ['stay', 'Stays, shared room', 28_000],
  ['food', 'Food', 18_000],
  ['transport', 'Cabs and car hire', 12_000],
  ['activities', 'Safari and sights', 11_000],
  ['domestic', 'Domestic flight', 10_000],
  ['tickets', 'Match tickets', 8_000],
  ['papers', 'ETA and insurance', 5_000],
  ['buffer', 'Buffer', 8_000],
]

export const seed = (): Trip => ({
  people: {
    a: { id: 'a', name: '', budget: 175_000, updatedAt: 0 },
    b: { id: 'b', name: '', budget: 175_000, updatedAt: 0 },
  },
  entries: {},
  tasks: {},
  stops: byId(
    stops.map(([id, date, time, kind, title, place, note]): Stop => ({
      id, date, time, kind, title, place, note, booked: false, updatedAt: 0,
    })),
  ),
  costs: byId(costs.map(([id, label, amount]): Cost => ({ id, label, amount, updatedAt: 0 }))),
})
