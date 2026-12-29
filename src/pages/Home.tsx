import { daysUntil, departure, shortDate, weekday } from '../dates'
import { live, PERSON_IDS, type Trip } from '../model'
import { inr, standing } from '../money'
import { Ground, Meter, Plates, Pair } from '../ui'
import { BigMatches } from '../BigMatch'
import { TicketWatch } from '../TicketWatch'
import { openTasks, TaskRow } from './Pending'

export function Home({ trip }: { trip: Trip }) {
  const start = departure(trip)
  const days = daysUntil(start)
  const months = Math.max(1, days / 30.44)
  const nextStops = live(trip.stops)
    .filter((s) => daysUntil(s.date) >= 0)
    .sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time))
    .slice(0, 4)

  return (
    <>
      <TicketWatch />
      <BigMatches trip={trip} />

      <section className="board" aria-label="Savings scoreboard">
        <Ground />
        <div className="board-top">
          <h1>South Africa 2027</h1>
          {days > 0 && (
            <p className="countdown">
              <Plates value={days} unit="days" />
              <span>{days === 1 ? 'day' : 'days'} until {shortDate(start)}</span>
            </p>
          )}
        </div>
        {PERSON_IDS.map((id) => {
          const s = standing(trip, id)
          return (
            <article key={id} className="innings" data-person={id}>
              <div>
                <h2>{trip.people[id]!.name}</h2>
                <p className="caption">₹ saved or already paid</p>
              </div>
              <Plates value={s.covered} />
              <p className="chase">
                {s.need === 0
                  ? <><strong>Budget covered</strong><span>Target was {inr(s.budget)}</span></>
                  : (
                    <>
                      <strong>Needs {inr(s.need)} more</strong>
                      <span>
                        {days > 0 ? `${inr(Math.ceil(s.need / months))} a month` : 'Trip has started'}, target {inr(s.budget)}
                      </span>
                    </>
                  )}
              </p>
              <Meter person={id} value={s.covered} max={s.budget} label={`${trip.people[id]!.name} covered`} />
            </article>
          )
        })}
      </section>

      <Pair trip={trip}>
        {(id) => {
          const open = openTasks(trip, id)
          return (
            <section key={id} data-person={id} className="lane">
              <h2>{trip.people[id]!.name} has {open.length || 'nothing'} pending</h2>
              <ul className="rows">{open.slice(0, 4).map((t) => <TaskRow key={t.id} task={t} />)}</ul>
              {open.length > 4 && <a href="#/pending">See all {open.length}</a>}
            </section>
          )
        }}
      </Pair>

      {nextStops.length > 0 && (
        <section className="lane">
          <h2>First on the itinerary</h2>
          <ul className="rows">
            {nextStops.map((s) => (
              <li key={s.id} className="row">
                <span className="when">{weekday(s.date)} {shortDate(s.date)}</span>
                <span className="what"><strong>{s.title}</strong><small>{s.place}</small></span>
              </li>
            ))}
          </ul>
          <a href="#/itinerary">See every day</a>
        </section>
      )}
    </>
  )
}
