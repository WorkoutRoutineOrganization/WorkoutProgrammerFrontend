import { useState } from 'react'
import type { FormEvent } from 'react'
import type { OneRepMax } from '../api.ts'
import { deleteOneRepMax, listEstimatedMaxes, setOneRepMax } from '../api.ts'
import { parseNumber, plural, sameName, showDate } from '../lib/format.ts'
import { findMax } from '../lib/oneRepMax.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'
import type { useOneRepMaxes } from '../lib/useOneRepMaxes.ts'
import { ErrorText } from './Status.tsx'
import { WeightIncrementSelect } from './WeightIncrementSelect.tsx'

interface Props {
  /** The exercises to enter a 1RM for. */
  exercises: string[]
  loaded: ReturnType<typeof useOneRepMaxes>
}

/** The 1RMs that turn a program's percentages into kilos, and how those are rounded. */
export function OneRepMaxes({ exercises, loaded }: Props) {
  const { data: maxes, error, update } = loaded
  if (exercises.length === 0) return null
  // The plan still works with only percentages.
  if (!maxes) return error ? <ErrorText>{`Couldn't load your 1RMs. ${error}`}</ErrorText> : null

  const entered = exercises.filter((name) => findMax(maxes, name) !== undefined).length
  return (
    <details className="one-rep-maxes">
      <summary>
        1RMs and weight step ({entered} of {exercises.length} entered)
      </summary>
      <WeightIncrementSelect />
      <MaxesForm exercises={exercises} maxes={maxes} update={update} />
    </details>
  )
}

interface FormProps {
  exercises: string[]
  maxes: OneRepMax[]
  update: (change: (maxes: OneRepMax[]) => OneRepMax[]) => void
}

function MaxesForm({ exercises, maxes, update }: FormProps) {
  // Only what was typed, by exercise. The rest shows what is saved.
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('')
  // Without the estimates, 1RMs can still be entered, so errors aren't shown.
  const { data: estimates } = useLoad('estimates', listEstimatedMaxes)
  const { isBusy, error, setError, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    setStatus('')
    const changes: { exercise: string; weight?: number }[] = []
    for (const [exercise, text] of Object.entries(typed)) {
      const weight = text.trim() === '' ? undefined : parseNumber(text)
      if (text.trim() !== '' && !weight) {
        return setError(`Give the 1RM for ${exercise} as a number above 0, such as 142.5.`)
      }
      if (weight !== findMax(maxes, exercise)) changes.push({ exercise, weight })
    }
    run(async () => {
      for (const { exercise, weight } of changes) {
        const saved = weight === undefined ? undefined : await setOneRepMax(exercise, weight)
        if (!saved) await deleteOneRepMax(exercise)
        update((maxes) => [
          ...maxes.filter((max) => !sameName(max.exercise, exercise)),
          ...(saved ? [saved] : []),
        ])
      }
      setTyped({})
      setStatus('Saved.')
    })
  }

  return (
    <form onSubmit={save}>
      <p className="muted">
        Use a recent max for each exercise itself. Leave one empty to see only percentages. Kilos
        are a guide, so go by the RPE when a top set feels heavier or lighter.
      </p>
      <div className="fields">
        {exercises.map((exercise) => {
          const max = maxes.find((max) => sameName(max.exercise, exercise))
          const estimate = estimates?.find((estimate) => sameName(estimate.exercise, exercise))
          const type = (text: string) => {
            setStatus('')
            setTyped({ ...typed, [exercise]: text })
          }
          return (
            <div key={exercise}>
              <label>
                {exercise}, kg
                <input
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  disabled={isBusy}
                  value={typed[exercise] ?? max?.weight_kg ?? ''}
                  onChange={(event) => type(event.target.value)}
                />
                <small>
                  {max ? `Entered ${showDate(max.updated_at.slice(0, 10))}` : 'Not entered'}
                </small>
              </label>
              {estimate && (
                <p className="estimate">
                  About {estimate.weight_kg} kg, estimated from {plural(estimate.sets, 'top set')}{' '}
                  up to {showDate(estimate.performed_on)}{' '}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => type(`${estimate.weight_kg}`)}
                  >
                    Use {estimate.weight_kg} kg
                  </button>
                </p>
              )}
            </div>
          )
        })}
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="buttons">
        <button className="primary" disabled={isBusy}>
          Save 1RMs
        </button>
        <span className="saved" role="status">
          {status}
        </span>
      </div>
    </form>
  )
}
