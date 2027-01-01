import { useState } from 'react'
import type { FormEvent } from 'react'
import { logMaxTest } from '../api.ts'
import { parseNumber, today } from '../lib/format.ts'
import { useAction } from '../lib/useAction.ts'
import { ExerciseSearch } from './ExerciseSearch.tsx'
import { ErrorText } from './Status.tsx'

/** Saves a 1RM that the user tested. */
export function MaxTestForm({ onLogged }: { onLogged: () => Promise<void> }) {
  const [exercise, setExercise] = useState('')
  const [weight, setWeight] = useState('')
  const [date, setDate] = useState(today)
  const [saved, setSaved] = useState('')
  const { isBusy, error, setError, run } = useAction()

  function submit(event: FormEvent) {
    event.preventDefault()
    setSaved('')
    const weight_kg = parseNumber(weight)
    if (!weight_kg) return setError('Enter the weight as a number above 0, such as 142.5.')
    run(async () => {
      await logMaxTest({ exercise, performed_on: date, weight_kg })
      setExercise('')
      setWeight('')
      setSaved('Test saved')
      await onLogged()
    })
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Save a test</h2>
      <p className="muted">
        The heaviest single you completed that day. Saving the same exercise and day again replaces
        it.
      </p>
      <div className="inline">
        <ExerciseSearch label="Exercise" value={exercise} onChange={setExercise} />
      </div>
      <div className="fields">
        <label>
          Weight in kg
          <input
            inputMode="decimal"
            autoComplete="off"
            value={weight}
            required
            onChange={(event) => setWeight(event.target.value)}
          />
        </label>
        <label>
          Date
          <input
            type="date"
            value={date}
            max={today()}
            required
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="count">
        <button className="primary" disabled={isBusy}>
          Save test
        </button>
        <span role="status" className={saved && 'saved'}>
          {saved}
        </span>
      </div>
    </form>
  )
}
