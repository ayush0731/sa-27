import { useState, type FormEvent } from 'react'
import { today } from '../dates'
import { PERSON_IDS, type PersonId, type Trip } from '../model'
import { inr, parseAmount } from '../money'
import { put } from '../store'
import { Field, formValues, Ground } from '../ui'

/** First run asks for savings too. Later it only edits names and budgets. */
export function PeopleForm({ trip, first, onDone }: { trip: Trip; first?: boolean; onDone?: () => void }) {
  const [error, setError] = useState('')

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = formValues(e.currentTarget)
    const rows = PERSON_IDS.map((id) => ({
      id,
      name: v[`name-${id}`]!,
      budget: parseAmount(v[`budget-${id}`]!),
      // An empty box or a 0 both mean nothing saved yet.
      saved: /^0*$/.test(v[`saved-${id}`] ?? '') ? 0 : parseAmount(v[`saved-${id}`]!),
    }))
    if (rows.some((r) => r.budget === null || r.saved === null)) {
      return setError('Enter amounts in rupees, such as 50000 or 1.2 lakh.')
    }
    for (const { id, name, budget, saved } of rows) {
      put('people', { id, name, budget: budget! })
      if (saved) {
        // Fixed id: if both phones run setup, the merge keeps one opening amount, not two.
        put('entries', { id: `opening-${id}`, person: id, kind: 'add', amount: saved, note: 'Saved so far', date: today() })
      }
    }
    onDone?.()
  }

  const row = (id: PersonId, legend: string) => (
    <fieldset key={id} data-person={id}>
      <legend>{legend}</legend>
      <Field label="Name">
        <input name={`name-${id}`} required maxLength={40} defaultValue={trip.people[id]!.name} autoComplete="off" />
      </Field>
      <Field label="Budget">
        <input name={`budget-${id}`} required inputMode="text" defaultValue={trip.people[id]!.budget.toLocaleString('en-IN')} />
      </Field>
      {first && (
        <Field label="Saved so far">
          <input name={`saved-${id}`} inputMode="text" placeholder="0" />
        </Field>
      )}
    </fieldset>
  )

  return (
    <form className="people-form" onSubmit={submit}>
      {row('a', 'First traveller')}
      {row('b', 'Second traveller')}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary">{first ? 'Start the board' : 'Save'}</button>
    </form>
  )
}

export function Setup({ trip }: { trip: Trip }) {
  return (
    <main className="setup">
      <Ground />
      <h1>Two people. One World Cup. {inr(175_000)} each.</h1>
      <p>
        Track what you have saved, what is still pending, and where you will be each day in South Africa.
        You only do this once. Every device with the trip code sees the same board.
      </p>
      <PeopleForm trip={trip} first />
    </main>
  )
}
