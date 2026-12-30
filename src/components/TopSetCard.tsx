import { useState } from 'react'
import type { FormEvent } from 'react'
import type { PlannedExercise, PlannedPlace, TopSetLog } from '../api.ts'
import { listTopSets, logSetsDone, logTopSet } from '../api.ts'
import {
  isVolumeTopSet,
  lighterWeight,
  parseNumber,
  plural,
  repsText,
  setsAfterName,
} from '../lib/format.ts'
import { estimateText } from '../lib/logText.ts'
import { useAction } from '../lib/useAction.ts'
import { useWeightIncrement } from '../lib/weightIncrement.ts'
import { EarlierLog } from './EarlierLog.tsx'
import { RpeSelect } from './RpeSelect.tsx'
import { ErrorText } from './Status.tsx'
import { Stepper } from './Stepper.tsx'

interface Props {
  programId: number
  place: PlannedPlace
  exercise: PlannedExercise
  date: string
  log?: TopSetLog
  onLog: (log: TopSetLog) => void
}

/** Logs a top set, and then how many sets were done after it. */
export function TopSetCard({ programId, place, exercise, date, log, onLog }: Props) {
  const plannedReps = exercise.top_set?.reps ?? 1
  const [isEditing, setIsEditing] = useState(!log)
  const [weight, setWeight] = useState(log ? `${log.weight_kg}` : '')
  const [reps, setReps] = useState(`${log?.reps ?? plannedReps}`)
  const [rpe, setRpe] = useState(log ? `${log.rpe}` : '')
  const { isBusy, error, setError, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    const weight_kg = parseNumber(weight)
    if (weight_kg === undefined) return setError('Give the weight as a number, such as 142.5.')
    run(async () => {
      const saved = await logTopSet(programId, {
        ...place,
        performed_on: date,
        weight_kg,
        reps: Number(reps),
        rpe: Number(rpe),
      })
      onLog(saved)
      setIsEditing(false)
    })
  }

  if (log && !isEditing) {
    return (
      <>
        <p className="done">
          <span>
            {log.weight_kg} kg × {log.reps} at RPE {log.rpe}
          </span>
          <button type="button" onClick={() => setIsEditing(true)}>
            Edit
          </button>
        </p>
        <p className="muted">{estimateText(log)}</p>
        <SetsAfter exercise={exercise} log={log} onLog={onLog} />
      </>
    )
  }

  return (
    <form onSubmit={save}>
      <EarlierLog
        place={place}
        programId={programId}
        list={listTopSets}
        isAlike={(earlier) => earlier.reps === plannedReps}
        text={(earlier) => `${earlier.weight_kg} kg × ${earlier.reps} at RPE ${earlier.rpe}`}
      />
      <div className="fields">
        <label>
          Weight, kg
          <input
            type="text"
            inputMode="decimal"
            autoComplete="off"
            required
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
          />
        </label>
        <label>
          Reps
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            required
            value={reps}
            onChange={(event) => setReps(event.target.value)}
          />
        </label>
        <RpeSelect label="RPE" value={rpe} required onChange={setRpe} />
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="buttons">
        <button className="primary" disabled={isBusy}>
          Save top set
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

interface SetsAfterProps {
  exercise: PlannedExercise
  log: TopSetLog
  onLog: (log: TopSetLog) => void
}

/** The dropsets or backoff sets to do after a logged top set, and how many were done. */
function SetsAfter({ exercise, log, onLog }: SetsAfterProps) {
  const isVolume = isVolumeTopSet(exercise)
  const noun = setsAfterName(exercise)
  const planned = isVolume ? log.planned_dropsets : log.planned_backoff_sets
  const done = isVolume ? log.dropsets_done : log.backoff_sets_done
  const [count, setCount] = useState(done ?? planned ?? exercise.sets)
  const { isBusy, error, run } = useAction()

  const increment = useWeightIncrement()
  const drop = exercise.top_set?.backoff_drop_percent ?? null
  const reps = isVolume ? log.dropset_reps : repsText(exercise)
  const weight =
    isVolume || drop === 0
      ? `at ${log.weight_kg} kg`
      : drop === null
        ? 'with 1–3 reps left'
        : `at about ${lighterWeight(log.weight_kg, drop, increment)} kg, ${drop}% lighter`

  const save = () =>
    run(async () => {
      onLog(await logSetsDone(log.id, isVolume ? { dropsets_done: count } : { backoff_sets_done: count }))
    })

  return (
    <div className="sets-after">
      <p>
        {done === null ? 'Now do' : 'Planned:'}{' '}
        <strong>
          {exercise.sets}
          {isVolume && '+'} × {reps}
        </strong>{' '}
        {noun}s {weight}.
        {isVolume && ' If more sets feel good, do them and go heavier soon.'}
      </p>
      {/* Logs from before these sets could be logged have no planned number. */}
      {planned !== null && (
        <div className="count">
          <Stepper noun={noun} value={count} min={0} onChange={setCount} />
          {done === count ? (
            <span className="saved" role="status">
              {plural(count, noun)} logged
            </span>
          ) : (
            <button type="button" className="primary" disabled={isBusy} onClick={save}>
              Save {plural(count, noun)}
            </button>
          )}
        </div>
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
