import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { Exercise, Goal, Muscle, Muscles } from '../api.ts'
import { addExercise, searchExercises, setMuscles } from '../api.ts'
import { MusclePicker } from '../components/MusclePicker.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import { MUSCLE_NAMES } from '../lib/coverage.ts'
import { rangeText } from '../lib/format.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'

const GOALS: Record<Goal, { name: string; reps: string }> = {
  competition: { name: 'Competition', reps: '1–3' },
  max_power: { name: 'Max power', reps: '1–5' },
  general_strength: { name: 'General strength', reps: '1–12' },
  bodybuilding: { name: 'Bodybuilding', reps: '8–20' },
}

const NO_MUSCLES: Muscles = { direct_muscles: [], indirect_muscles: [] }

/** The most exercises that the API returns for one search. */
const SEARCH_LIMIT = 20

export function ExercisesPage() {
  const [text, setText] = useState('')
  // What is searched for, which follows the text once typing pauses.
  const [search, setSearch] = useState('')
  const [added, setAdded] = useState(0)
  const { data: exercises, error, update } = useLoad(`${added} ${search}`, () => searchExercises(search))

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
              <ListedExercise
                key={exercise.name}
                exercise={exercise}
                onChange={(changed) =>
                  update((all) => all.map((other) => (other === exercise ? changed : other)))
                }
              />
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

const names = (muscles: Muscle[]) => muscles.map((muscle) => MUSCLE_NAMES[muscle]).join(', ')

interface ListedProps {
  exercise: Exercise
  onChange: (exercise: Exercise) => void
}

function ListedExercise({ exercise, onChange }: ListedProps) {
  const { direct_muscles: direct, indirect_muscles: indirect } = exercise
  // The muscles being chosen, while they are being changed.
  const [draft, setDraft] = useState<Muscles>()
  const { isBusy, error, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    run(async () => {
      onChange(await setMuscles(exercise.name, draft!))
      setDraft(undefined)
    })
  }

  return (
    <li>
      <strong>{exercise.name}</strong>
      <span className="muted">
        {GOALS[exercise.goal].name}, {rangeText(exercise.rep_range)} reps
      </span>
      {draft ? (
        <form className="wide" onSubmit={save}>
          <MusclePicker muscles={draft} onChange={setDraft} />
          <div className="buttons">
            <button className="primary" disabled={isBusy}>
              Save muscles
            </button>
            <button type="button" onClick={() => setDraft(undefined)}>
              Cancel
            </button>
          </div>
          <ErrorText>{error}</ErrorText>
        </form>
      ) : (
        <div className="wide muscles">
          <span className="muted">
            {direct.length + indirect.length === 0 && 'No muscles chosen, so it isn’t counted.'}
            {names(direct)}
            {indirect.length > 0 && ` (assisting: ${names(indirect)})`}
          </span>
          <button
            type="button"
            aria-label={`Change the muscles of ${exercise.name}`}
            onClick={() => setDraft(exercise)}
          >
            Change
          </button>
        </div>
      )}
    </li>
  )
}

function AddExercise({ onAdded }: { onAdded: (name: string) => void }) {
  const [name, setName] = useState('')
  const [goal, setGoal] = useState<Goal>('general_strength')
  const [min, setMin] = useState('')
  const [max, setMax] = useState('')
  const [muscles, setChosenMuscles] = useState(NO_MUSCLES)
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
        ...muscles,
      })
      setStatus(`Added ${exercise.name}, ${rangeText(exercise.rep_range)} reps.`)
      setName('')
      setMin('')
      setMax('')
      setChosenMuscles(NO_MUSCLES)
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
        <MusclePicker muscles={muscles} onChange={setChosenMuscles} />
        <button className="primary" disabled={isBusy}>
          Add to list
        </button>
      </form>
      <ErrorText>{error}</ErrorText>
      <p role="status">{status}</p>
    </details>
  )
}
