import { useState, type FormEvent } from 'react'
import { daysUntil, shortDate } from '../dates'
import { live, PERSON_IDS, type PersonId, type Task, type Trip } from '../model'
import { newId, put } from '../store'
import { Field, formValues, Modal, Pair, removeWithUndo } from '../ui'

const tasksOf = (trip: Trip, person: PersonId) =>
  live(trip.tasks)
    .filter((t) => t.person === person)
    .sort((x, y) => (x.due || '9999').localeCompare(y.due || '9999') || x.title.localeCompare(y.title))

export const openTasks = (trip: Trip, person: PersonId) => tasksOf(trip, person).filter((t) => !t.done)

export function Pending({ trip }: { trip: Trip }) {
  const [editing, setEditing] = useState<Task | null>(null)

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const v = formValues(form)
    const owners = v.person === 'both' ? PERSON_IDS : [v.person as PersonId]
    for (const person of owners) {
      put('tasks', { id: newId(), person, title: v.title!, note: '', due: v.due!, done: false })
    }
    form.reset()
  }

  return (
    <>
      <header className="page-head"><h1>Pending</h1></header>
      <form className="add-task" onSubmit={add}>
        <Field label="What needs doing"><input name="title" required maxLength={200} autoComplete="off" /></Field>
        <Field label="Who">
          <select name="person">
            <option value="both">Both, one each</option>
            {PERSON_IDS.map((id) => <option key={id} value={id}>{trip.people[id]!.name}</option>)}
          </select>
        </Field>
        <Field label="Due"><input name="due" type="date" /></Field>
        <button className="primary">Add task</button>
      </form>
      <Pair trip={trip}>
        {(id) => {
          const all = tasksOf(trip, id)
          const open = all.filter((t) => !t.done)
          const done = all.filter((t) => t.done)
          return (
            <section key={id} data-person={id} className="lane">
              <h2>{trip.people[id]!.name}: {open.length} pending</h2>
              {open.length === 0 && <p className="empty">{done.length > 0 ? 'All done.' : 'No tasks yet.'}</p>}
              <ul className="rows">{open.map((t) => <TaskRow key={t.id} task={t} onEdit={setEditing} />)}</ul>
              {done.length > 0 && (
                <details>
                  <summary>{done.length} done</summary>
                  <ul className="rows">{done.map((t) => <TaskRow key={t.id} task={t} onEdit={setEditing} />)}</ul>
                </details>
              )}
            </section>
          )
        }}
      </Pair>
      {editing && <TaskForm trip={trip} task={editing} onClose={() => setEditing(null)} />}
    </>
  )
}

export function TaskRow({ task, onEdit }: { task: Task; onEdit?: (task: Task) => void }) {
  const late = !task.done && task.due !== '' && daysUntil(task.due) < 0
  return (
    <li className="row task" data-done={task.done}>
      <label>
        <input type="checkbox" checked={task.done} onChange={() => put('tasks', { ...task, done: !task.done })} />
        <span className="what"><strong>{task.title}</strong>{task.note && <small>{task.note}</small>}</span>
      </label>
      {task.due && <span className={late ? 'due late' : 'due'}>{late ? 'Late, ' : ''}{shortDate(task.due)}</span>}
      {onEdit && <button type="button" className="quiet" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>Edit</button>}
    </li>
  )
}

function TaskForm({ trip, task, onClose }: { trip: Trip; task: Task; onClose: () => void }) {
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const v = formValues(e.currentTarget)
    put('tasks', { ...task, title: v.title!, note: v.note!, due: v.due!, person: v.person as PersonId })
    onClose()
  }
  return (
    <Modal title="Edit task" onClose={onClose}>
      <form onSubmit={submit}>
        <Field label="What needs doing"><input name="title" required maxLength={200} defaultValue={task.title} /></Field>
        <div className="grid2">
          <Field label="Who">
            <select name="person" defaultValue={task.person}>
              {PERSON_IDS.map((id) => <option key={id} value={id}>{trip.people[id]!.name}</option>)}
            </select>
          </Field>
          <Field label="Due"><input name="due" type="date" defaultValue={task.due} /></Field>
        </div>
        <Field label="Note"><textarea name="note" rows={3} maxLength={1000} defaultValue={task.note} /></Field>
        <footer>
          <button type="button" className="quiet" onClick={() => { removeWithUndo('tasks', task, `Deleted "${task.title}".`); onClose() }}>Delete</button>
          <button className="primary">Save task</button>
        </footer>
      </form>
    </Modal>
  )
}
