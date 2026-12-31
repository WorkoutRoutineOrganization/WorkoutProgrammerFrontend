import { useState } from 'react'
import type { Day, Exercise, TopSetChoice } from '../api.ts'
import { DAYS } from '../api.ts'
import type { ExerciseDraft } from '../lib/draft.ts'
import { hasEndurance, toggleDay, withEndurance } from '../lib/draft.ts'
import { plural, rangeText, shortDay } from '../lib/format.ts'
import { DayTopSet } from './DayTopSet.tsx'
import { ExerciseSearch } from './ExerciseSearch.tsx'
import { NumberSelect } from './NumberSelect.tsx'

const MAX_CHOSEN_REPS = 12

interface Props {
  exercise: ExerciseDraft
  number: number
  onChange: (exercise: ExerciseDraft) => void
  onRemove: () => void
  /** Left out for the first exercise. */
  onMoveUp?: () => void
}

/** One exercise in the form for a new program. */
export function ExerciseEditor({ exercise, number, onChange, onRemove, onMoveUp }: Props) {
  // What the exercise list says about it. `undefined` until it is looked up.
  const [known, setKnown] = useState<Exercise | null>()
  const range = known?.rep_range
  const name = exercise.name.trim()

  const changeTopSet = (day: Day, topSet?: TopSetChoice) =>
    onChange({
      ...withEndurance(exercise, day, false),
      topSets: { ...exercise.topSets, [day]: topSet },
    })

  return (
    <article className="card" aria-label={name || `Exercise ${number}`}>
      <ExerciseSearch
        label={`Exercise ${number}`}
        value={exercise.name}
        onChange={(name) => {
          setKnown(undefined)
          onChange({ ...exercise, name })
        }}
        onMatch={setKnown}
      />
      {name && known && <p className="muted">Suggested for {rangeText(known.rep_range)} reps.</p>}
      {name && known === null && (
        <p className="muted">Not in the exercise list, so only the week sets its reps.</p>
      )}

      <fieldset className="days">
        <legend>Days</legend>
        {DAYS.map((day) => (
          <label key={day}>
            <input
              type="checkbox"
              checked={exercise.days.includes(day)}
              onChange={() => onChange(toggleDay(exercise, day))}
            />
            <span>{shortDay(day)}</span>
          </label>
        ))}
      </fieldset>

      {exercise.days.map((day) => (
        <DayTopSet
          key={day}
          day={day}
          topSet={exercise.topSets[day]}
          isEndurance={hasEndurance(exercise, day)}
          range={range}
          onChange={(topSet) => changeTopSet(day, topSet)}
          onEndurance={() => onChange(withEndurance(exercise, day, true))}
        />
      ))}

      <div className="row">
        <NumberSelect
          label="Reps per set"
          value={exercise.reps}
          min={range?.min ?? 1}
          max={Math.min(range?.max ?? MAX_CHOSEN_REPS, MAX_CHOSEN_REPS)}
          text={(reps) => plural(reps, 'rep')}
          onChange={(reps) => onChange({ ...exercise, reps })}
        />
        <div className="buttons">
          {onMoveUp && (
            <button type="button" onClick={onMoveUp}>
              Move up
            </button>
          )}
          <button type="button" onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
    </article>
  )
}
