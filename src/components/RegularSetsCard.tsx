import { useState } from 'react'
import type { FormEvent } from 'react'
import type { PlannedExercise, PlannedPlace, RegularSetLog } from '../api.ts'
import { listRegularSets, logRegularSets } from '../api.ts'
import { parseNumber, repsText } from '../lib/format.ts'
import { regularSetsText } from '../lib/logText.ts'
import { useAction } from '../lib/useAction.ts'
import { EarlierLog } from './EarlierLog.tsx'
import { RpeSelect } from './RpeSelect.tsx'
import { ErrorText } from './Status.tsx'
import { Stepper } from './Stepper.tsx'

interface Props {
  programId: number
  place: PlannedPlace
  exercise: PlannedExercise
  date: string
  log?: RegularSetLog
  onLog: (log: RegularSetLog) => void
}

const optional = (value: string) => (value === '' ? undefined : Number(value))

/** Logs all sets of an exercise without a top set at once. */
export function RegularSetsCard({ programId, place, exercise, date, log, onLog }: Props) {
  const [isEditing, setIsEditing] = useState(!log)
  const [weight, setWeight] = useState(log ? `${log.weight_kg}` : '')
  const [sets, setSets] = useState(log?.sets_done ?? exercise.sets)
  const [reps, setReps] = useState(`${log?.reps ?? exercise.reps ?? ''}`)
  const [lastReps, setLastReps] = useState(`${log?.last_set_reps ?? ''}`)
  const [lastRpe, setLastRpe] = useState(`${log?.last_set_rpe ?? ''}`)
  const { isBusy, error, setError, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    const weight_kg = parseNumber(weight)
    if (weight_kg === undefined) {
      return setError('Give the weight as a number, such as 82.5, or 0 for bodyweight.')
    }
    run(async () => {
      const saved = await logRegularSets(programId, {
        ...place,
        performed_on: date,
        weight_kg,
        sets_done: sets,
        reps: Number(reps),
        last_set_reps: optional(lastReps),
        last_set_rpe: optional(lastRpe),
      })
      onLog(saved)
      setIsEditing(false)
    })
  }

  if (log && !isEditing) {
    return (
      <p className="done">
        <span>{regularSetsText(log)}</span>
        <button type="button" onClick={() => setIsEditing(true)}>
          Edit
        </button>
      </p>
    )
  }

  return (
    <form onSubmit={save}>
      <EarlierLog
        place={place}
        programId={programId}
        list={listRegularSets}
        isAlike={(earlier) => earlier.reps === exercise.reps}
        text={regularSetsText}
      />
      <div className="fields">
        <label>
          Weight, kg
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0 = bodyweight"
            required
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
          />
        </label>
        <label>
          Reps per set
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            placeholder={repsText(exercise)}
            required
            value={reps}
            onChange={(event) => setReps(event.target.value)}
          />
        </label>
        <div className="field">
          <span>Sets</span>
          <Stepper noun="set" value={sets} min={1} onChange={setSets} />
        </div>
      </div>
      <details open={lastReps !== '' || lastRpe !== '' || undefined}>
        <summary>Last set (optional)</summary>
        <div className="fields">
          <label>
            Reps, if different
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={lastReps}
              onChange={(event) => setLastReps(event.target.value)}
            />
          </label>
          <RpeSelect label="RPE" value={lastRpe} onChange={setLastRpe} />
        </div>
      </details>
      <ErrorText>{error}</ErrorText>
      <div className="buttons">
        <button className="primary" disabled={isBusy}>
          Save sets
        </button>
        {log && (
          <button type="button" onClick={() => setIsEditing(false)}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
