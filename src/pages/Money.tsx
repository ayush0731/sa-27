import { useState, type FormEvent } from 'react'
import { shortDate, today } from '../dates'
import { live, PERSON_IDS, type Cost, type EntryKind, type PersonId, type Trip } from '../model'
import { inr, parseAmount, standing } from '../money'
import { newId, put } from '../store'
import { Field, formValues, Meter, Modal, removeWithUndo, toast } from '../ui'
import { PeopleForm } from './Setup'

const KINDS: { kind: EntryKind; label: string; action: string; past: string }[] = [
  { kind: 'add', label: 'Add', action: 'Add money', past: 'Added' },
  { kind: 'out', label: 'Take out', action: 'Take out money', past: 'Took out' },
  { kind: 'trip', label: 'Paid for trip', action: 'Record payment', past: 'Paid' },
]

export function Money({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState(false)
  return (
    <>
      <header className="page-head">
        <h1>Money</h1>
        <button type="button" onClick={() => setEditing(true)}>Edit names and budget</button>
      </header>
      <div className="pair">
        {PERSON_IDS.map((id) => <Wallet key={id} trip={trip} person={id} />)}
      </div>
      <CostPlan trip={trip} />
      {editing && (
        <Modal title="Names and budget" onClose={() => setEditing(false)}>
          <PeopleForm trip={trip} onDone={() => setEditing(false)} />
        </Modal>
      )}
    </>
  )
}

function Wallet({ trip, person }: { trip: Trip; person: PersonId }) {
  const [kind, setKind] = useState<EntryKind>('add')
  const [error, setError] = useState('')
  const { name } = trip.people[person]!
  const s = standing(trip, person)
  const costs = live(trip.costs).sort((x, y) => y.amount - x.amount)
  const history = live(trip.entries)
    .filter((e) => e.person === person)
    .sort((x, y) => y.date.localeCompare(x.date) || y.updatedAt - x.updatedAt)

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const v = formValues(form)
    const amount = parseAmount(v.amount!)
    if (amount === null) return setError('Enter an amount in rupees, such as 5000 or 1.2 lakh.')
    if (kind !== 'add' && amount > s.inHand) {
      return setError(`${name} has ${inr(Math.max(0, s.inHand))} in hand. Add money first.`)
    }
    put('entries', {
      id: newId(), person, kind, amount, note: v.note!, date: today(),
      ...(kind === 'trip' ? { cost: v.cost } : {}),
    })
    setError('')
    form.reset()
    toast(`${KINDS.find((k) => k.kind === kind)!.past} ${inr(amount)} for ${name}.`)
  }

  return (
    <section className="lane wallet" data-person={person}>
      <h2>{name}</h2>
      <p className="in-hand"><strong>{inr(s.inHand)}</strong> in hand</p>
      <Meter person={person} value={s.covered} max={s.budget} label={`${name} covered`} />
      <dl>
        <div><dt>Paid for trip</dt><dd>{inr(s.paid)}</dd></div>
        <div><dt>Still needed</dt><dd>{inr(s.need)}</dd></div>
        <div><dt>Budget</dt><dd>{inr(s.budget)}</dd></div>
      </dl>

      <form onSubmit={submit}>
        <div className="segments" role="radiogroup" aria-label={`Money change for ${name}`}>
          {KINDS.map((k) => (
            <label key={k.kind}>
              <input
                type="radio" name={`kind-${person}`} checked={kind === k.kind}
                onChange={() => { setKind(k.kind); setError('') }}
              />
              <span>{k.label}</span>
            </label>
          ))}
        </div>
        <div className="grid2">
          <Field label="Amount"><input name="amount" required inputMode="text" placeholder="5,000" autoComplete="off" /></Field>
          <Field label="Note"><input name="note" maxLength={200} placeholder="Optional" autoComplete="off" /></Field>
        </div>
        {kind === 'trip' && (
          <Field label="Goes towards">
            <select name="cost">{costs.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
          </Field>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary">{KINDS.find((k) => k.kind === kind)!.action}</button>
      </form>

      <h3>History</h3>
      {history.length === 0
        ? <p className="empty">No entries yet. Add what {name} has saved.</p>
        : (
          <ul className="rows history">
            {history.map((e) => (
              <li key={e.id} className="row">
                <span className="when">{shortDate(e.date)}</span>
                <span className="what">
                  <strong>{e.kind === 'add' ? '+' : '−'}{inr(e.amount)}</strong>
                  <small>
                    {[e.kind === 'trip' ? `Paid: ${trip.costs[e.cost ?? '']?.label ?? 'Trip'}` : e.kind === 'out' && 'Took out', e.note]
                      .filter(Boolean).join(', ')}
                  </small>
                </span>
                <button
                  type="button" className="quiet" aria-label={`Delete ${inr(e.amount)} entry`}
                  onClick={() => removeWithUndo('entries', e, `Deleted ${inr(e.amount)} entry.`)}
                >Delete</button>
              </li>
            ))}
          </ul>
        )}
    </section>
  )
}

function CostPlan({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState<Cost | 'new' | null>(null)
  const costs = live(trip.costs).sort((x, y) => y.amount - x.amount)
  const planned = costs.reduce((n, c) => n + c.amount, 0)
  const payments = live(trip.entries).filter((e) => e.kind === 'trip')
  const paid = (person: PersonId, cost?: string) =>
    payments.filter((e) => e.person === person && (!cost || e.cost === cost)).reduce((n, e) => n + e.amount, 0)

  return (
    <section className="lane">
      <header className="page-head">
        <div>
          <h2>Where the budget goes</h2>
          <p className="hint">Cost per person. The starting figures are estimates, so replace them with real quotes.</p>
        </div>
        <button type="button" onClick={() => setEditing('new')}>Add cost</button>
      </header>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Cost</th><th scope="col">Planned</th>
              {PERSON_IDS.map((id) => <th scope="col" key={id}>{trip.people[id]!.name} paid</th>)}
              <th scope="col"><span className="sr">Edit</span></th>
            </tr>
          </thead>
          <tbody>
            {costs.map((c) => (
              <tr key={c.id}>
                <th scope="row">{c.label}</th><td>{inr(c.amount)}</td>
                {PERSON_IDS.map((id) => <td key={id} className={paid(id, c.id) > c.amount ? 'over' : ''}>{inr(paid(id, c.id))}</td>)}
                <td><button type="button" className="quiet" aria-label={`Edit ${c.label}`} onClick={() => setEditing(c)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th><td>{inr(planned)}</td>
              {PERSON_IDS.map((id) => <td key={id}>{inr(paid(id))}</td>)}<td />
            </tr>
          </tfoot>
        </table>
      </div>
      {PERSON_IDS.map((id) => {
        const gap = planned - trip.people[id]!.budget
        return gap > 0 && <p key={id} className="error">The plan is {inr(gap)} over {trip.people[id]!.name}'s budget.</p>
      })}
      {editing && <CostForm cost={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  )
}

function CostForm({ cost, onClose }: { cost: Cost | null; onClose: () => void }) {
  const [error, setError] = useState('')
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = formValues(e.currentTarget)
    const amount = parseAmount(v.amount!)
    if (amount === null) return setError('Enter an amount in rupees, such as 5000 or 1.2 lakh.')
    put('costs', { id: cost?.id ?? newId(), label: v.label!, amount })
    onClose()
  }
  return (
    <Modal title={cost ? 'Edit cost' : 'Add cost'} onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="Cost"><input name="label" required maxLength={80} defaultValue={cost?.label} /></Field>
        <Field label="Planned per person"><input name="amount" required inputMode="text" defaultValue={cost?.amount.toLocaleString('en-IN')} /></Field>
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {cost && (
            <button type="button" className="quiet" onClick={() => { removeWithUndo('costs', cost, `Deleted ${cost.label}.`); onClose() }}>Delete</button>
          )}
          <button className="primary">Save cost</button>
        </footer>
      </form>
    </Modal>
  )
}
