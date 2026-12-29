import { useState, type FormEvent } from 'react'
import { longDate, shortDate, weekday } from '../dates'
import { live, STOP_KINDS, type Stop, type StopKind, type Trip } from '../model'
import { INDIA_MATCHES } from '../seed'
import { newId, put } from '../store'
import { Field, formValues, Modal, removeWithUndo } from '../ui'

const KIND_LABEL: Record<StopKind, string> = { match: 'Match', travel: 'Travel', stay: 'Stay', explore: 'Explore' }

export function Itinerary({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState<Stop | 'new' | null>(null)
  const stops = live(trip.stops).sort((x, y) => (x.date + x.time).localeCompare(y.date + y.time))
  const days = Map.groupBy(stops, (s) => s.date)
  const booked = stops.filter((s) => s.booked).length

  const addMatch = (m: (typeof INDIA_MATCHES)[number]) =>
    put('stops', {
      id: newId(), date: m.date, time: '10:00', kind: 'match', title: `India v ${m.opponent}`,
      place: `${m.venue}, ${m.city}`, note: '1:30 pm IST.', booked: false,
    })

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Itinerary</h1>
          <p className="hint">{booked} of {stops.length} booked. This is a draft until match tickets are confirmed.</p>
        </div>
        <button type="button" className="primary" onClick={() => setEditing('new')}>Add stop</button>
      </header>

      <section className="fixtures" aria-label="India's group matches">
        <h2>India's group matches</h2>
        <ul>
          {INDIA_MATCHES.map((m) => {
            const planned = stops.some((s) => s.kind === 'match' && s.date === m.date)
            return (
              <li key={m.date} data-planned={planned}>
                <span>{weekday(m.date)} {shortDate(m.date)}</span>
                <strong>{m.opponent}</strong>
                <small>{m.venue}, {m.city}</small>
                {planned
                  ? <em>In the plan</em>
                  : <button type="button" onClick={() => addMatch(m)} aria-label={`Add India v ${m.opponent} to the plan`}>Add to plan</button>}
              </li>
            )
          })}
        </ul>
        <p className="hint">All start at 10:00 am local, 1:30 pm IST. Fixtures checked 29 December 2026.</p>
      </section>

      {stops.length === 0 && <p className="empty">No stops yet. Add the first one.</p>}
      <ol className="days">
        {[...days].map(([date, list]) => (
          <li key={date}>
            <h2>{longDate(date)}</h2>
            <ul className="rows">
              {list.map((s) => (
                <li key={s.id} className="row stop" data-kind={s.kind}>
                  <span className="when">{s.time || 'Any time'}<small>{KIND_LABEL[s.kind]}</small></span>
                  <span className="what">
                    <strong>{s.title}</strong><small>{s.place}</small>{s.note && <small>{s.note}</small>}
                  </span>
                  <label className="booked">
                    <input type="checkbox" checked={s.booked} aria-label={`${s.title} booked`} onChange={() => put('stops', { ...s, booked: !s.booked })} />
                    Booked
                  </label>
                  <button type="button" className="quiet" aria-label={`Edit ${s.title}`} onClick={() => setEditing(s)}>Edit</button>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {editing && <StopForm stop={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function StopForm({ stop, onClose }: { stop: Stop | null; onClose: () => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = formValues(e.currentTarget)
    put('stops', {
      id: stop?.id ?? newId(), booked: stop?.booked ?? false, kind: v.kind as StopKind,
      date: v.date!, time: v.time!, title: v.title!, place: v.place!, note: v.note!,
    })
    onClose()
  }
  return (
    <Modal title={stop ? 'Edit stop' : 'Add stop'} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Title"><input name="title" required maxLength={200} defaultValue={stop?.title} /></Field>
        <Field label="Place"><input name="place" maxLength={200} defaultValue={stop?.place} /></Field>
        <div className="grid2">
          <Field label="Date"><input name="date" type="date" required defaultValue={stop?.date ?? '2027-10-05'} /></Field>
          <Field label="Local time"><input name="time" type="time" defaultValue={stop?.time} /></Field>
        </div>
        <Field label="Type">
          <select name="kind" defaultValue={stop?.kind ?? 'explore'}>
            {STOP_KINDS.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
          </select>
        </Field>
        <Field label="Note"><textarea name="note" rows={3} maxLength={1000} defaultValue={stop?.note} /></Field>
        <footer>
          {stop && (
            <button type="button" className="quiet" onClick={() => { removeWithUndo('stops', stop, `Deleted "${stop.title}".`); onClose() }}>Delete</button>
          )}
          <button className="primary">Save stop</button>
        </footer>
      </form>
    </Modal>
  )
}
