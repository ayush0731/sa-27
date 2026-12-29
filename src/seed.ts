import type { Cost, PersonId, Stop, StopKind, Task, Trip } from './model'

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

const eachTasks: [slug: string, title: string, due: string, note: string][] = [
  ['passport', 'Check passport validity', '2027-01-15', 'Valid 30+ days after return, with 2 blank pages.'],
  ['tickets', 'Sign up for Phase 2 match tickets', '2027-01-31', 'Phase 2 opens early 2027. Buy only at tickets.cricketworldcup.com.'],
  ['leave', 'Get leave approved', '2027-06-30', 'Draft plan needs 5 to 16 October.'],
  ['eta', 'Apply for South Africa ETA', '2027-08-15', 'About R500 at eta.dha.gov.za. Confirm the rules there first.'],
  ['insurance', 'Buy travel insurance', '2027-09-10', ''],
  ['forex', 'Get a forex card and some rand', '2027-09-20', ''],
]
const ownedTasks: [slug: string, person: PersonId, title: string, due: string, note: string][] = [
  ['flights', 'a', 'Book international flights', '2027-05-31', 'Into Cape Town, home from Johannesburg.'],
  ['domestic', 'a', 'Book Cape Town to Johannesburg flight', '2027-07-15', ''],
  ['stay-cpt', 'b', 'Book Cape Town stay', '2027-04-30', 'Match week fills early. Pick free cancellation.'],
  ['stay-jnb', 'b', 'Book Johannesburg stay', '2027-04-30', 'One base covers Wanderers and Centurion.'],
]

const task = (id: string, person: PersonId, title: string, due: string, note: string): Task => ({
  id, person, title, due, note, done: false, updatedAt: 0,
})

const stops: [date: string, time: string, kind: StopKind, title: string, place: string, note: string][] = [
  ['2027-10-05', '', 'travel', 'Fly from India', 'India to Cape Town', 'One stop on most routes.'],
  ['2027-10-06', '', 'stay', 'Check in and rest', 'Cape Town', 'Four nights.'],
  ['2027-10-07', '10:00', 'match', 'India v Australia', 'Newlands, Cape Town', '1:30 pm IST.'],
  ['2027-10-08', '08:00', 'explore', 'Table Mountain', 'Cape Town', 'Go early. The cableway closes in high wind.'],
  ['2027-10-08', '15:00', 'explore', 'Bo-Kaap and the V&A Waterfront', 'Cape Town', ''],
  ['2027-10-09', '08:00', 'explore', 'Cape Point and Boulders Beach penguins', 'Cape Peninsula', 'Full day by car.'],
  ['2027-10-09', '20:00', 'travel', 'Fly to Johannesburg', 'Cape Town to Johannesburg', 'About two hours.'],
  ['2027-10-10', '10:00', 'match', 'India v Pakistan', 'Wanderers, Johannesburg', '1:30 pm IST.'],
  ['2027-10-11', '10:00', 'explore', 'Soweto and the Apartheid Museum', 'Johannesburg', 'Check Monday opening hours.'],
  ['2027-10-12', '05:00', 'explore', 'Safari day at Pilanesberg', 'Pilanesberg National Park', 'Leave before sunrise.'],
  ['2027-10-13', '', 'explore', 'Free day', 'Johannesburg', ''],
  ['2027-10-14', '10:00', 'match', 'India v Afghanistan', 'SuperSport Park, Centurion', '1:30 pm IST.'],
  ['2027-10-15', '', 'travel', 'Fly home', 'Johannesburg to India', 'Land on the 16th.'],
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
  tasks: byId([
    ...eachTasks.flatMap(([slug, title, due, note]) => [
      task(`${slug}-a`, 'a', title, due, note),
      task(`${slug}-b`, 'b', title, due, note),
    ]),
    ...ownedTasks.map(([slug, person, title, due, note]) => task(slug, person, title, due, note)),
  ]),
  stops: byId(
    stops.map(([date, time, kind, title, place, note], i): Stop => ({
      id: `stop-${i}`, date, time, kind, title, place, note, booked: false, updatedAt: 0,
    })),
  ),
  costs: byId(costs.map(([id, label, amount]): Cost => ({ id, label, amount, updatedAt: 0 }))),
})
