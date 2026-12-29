import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Goal } from '../api.ts'
import { addExercise, searchExercises } from '../api.ts'
import { ErrorText, Loading } from '../components/Status.tsx'
import { rangeText } from '../lib/format.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'

const GOALS: Record<Goal, { name: string; reps: string }> = {
  competition: { name: 'Competition', reps: '1–3' },
  max_power: { name: 'Max power', reps: '1–5' },
  general_strength: { name: 'General strength', reps: '1–12' },
  bodybuilding: { name: 'Bodybuilding', reps: '8–20' },
}

/** The most exercises that the API returns for one search. */
const SEARCH_LIMIT = 20

export function ExercisesPage() {
  const [text, setText] = useState('')
  // What is searched for, which follows the text once typing pauses.
  const [search, setSearch] = useState('')
  const [added, setAdded] = useState(0)
  const { data: exercises, error } = useLoad(`${added} ${search}`, () => searchExercises(search))

  useEffect(() => {
    const timer = setTimeout(() => setSearch(text), 150)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <>
      <h1>Exercises</h1>
      <AddExercise
        onAdded={(name) => {
          setText(name)
          setSearch(name)
          setAdded(added + 1)
        }}
      />
      <label>
        Search
        <input type="search" value={text} onChange={(event) => setText(event.target.value)} />
      </label>
      {!exercises ? (
        <Loading error={error} />
      ) : exercises.length === 0 ? (
        <p>No exercise matches. You can add it above.</p>
      ) : (
        <>
          <ul className="list">
            {exercises.map((exercise) => (
              <li key={exercise.name}>
                <strong>{exercise.name}</strong>
                <span className="muted">
                  {GOALS[exercise.goal].name}, {rangeText(exercise.rep_range)} reps
                </span>
              </li>
            ))}
          </ul>
          {exercises.length === SEARCH_LIMIT && (
            <p className="muted">Only the first {SEARCH_LIMIT} are shown. Search to find others.</p>
          )}
        </>
      )}
    </>
  )
}

function AddExercise({ onAdded }: { onAdded: (name: string) => void }) {
  const [name, setName] = useState('')
  const [goal, setGoal] = useState<Goal>('general_strength')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')
  const [status, setStatus] = useState('')
  const { isBusy, error, run } = useAction()

  function add(event: FormEvent) {
    event.preventDefault()
    setStatus('')
    run(async () => {
      const exercise = await addExercise({
        name,
        goal,
        min_reps: min === '' ? undefined : Number(min),
        max_reps: max === '' ? undefined : Number(max),
      })
      setStatus(`Added ${exercise.name}, ${rangeText(exercise.rep_range)} reps.`)
      setName('')
      setMin('')
      setMax('')
      onAdded(exercise.name)
    })
  }

  return (
    <details>
      <summary>Add an exercise</summary>
      <form onSubmit={add}>
        <div className="fields">
          <label>
            Name
            <input
              type="text"
              maxLength={100}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label>
            Trained for
            <select value={goal} onChange={(event) => setGoal(event.target.value as Goal)}>
              {Object.entries(GOALS).map(([goal, { name, reps }]) => (
                <option key={goal} value={goal}>
                  {name} ({reps} reps)
                </option>
              ))}
            </select>
          </label>
          <label>
            Lowest reps (optional)
            <input
              type="number"
              min={1}
              max={100}
              value={min}
              onChange={(event) => setMin(event.target.value)}
            />
          </label>
          <label>
            Highest reps (optional)
            <input
              type="number"
              min={1}
              max={100}
              value={max}
              onChange={(event) => setMax(event.target.value)}
            />
          </label>
        </div>
        <button className="primary" disabled={isBusy}>
          Add to list
        </button>
      </form>
      <ErrorText>{error}</ErrorText>
      <p role="status">{status}</p>
    </details>
  )
}
