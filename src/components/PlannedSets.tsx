import type { PlannedExercise } from '../api.ts'
import {
  isVolumeTopSet,
  loadText,
  percentText,
  repsLeftText,
  setsAfterName,
  setsText,
} from '../lib/format.ts'
import { useWeightIncrement } from '../lib/weightIncrement.ts'

interface Props {
  exercise: PlannedExercise
  /** The exercise's 1RM in kg, if it was entered. */
  oneRepMax?: number
}

/** What the program says to do for one exercise. */
export function PlannedSets({ exercise, oneRepMax }: Props) {
  const increment = useWeightIncrement()
  const top = exercise.top_set
  return (
    <ul className="planned-sets">
      {top && (
        <li>
          <strong>1 × {top.reps}</strong> {isVolumeTopSet(exercise) ? 'volume topset' : 'top set'} at
          RPE {top.rpe} ({repsLeftText(top.rpe)}), about{' '}
          {percentText(top.percent_of_one_rep_max, oneRepMax, increment)}
        </li>
      )}
      <li>
        <strong>{setsText(exercise)}</strong> {top ? `${setsAfterName(exercise)}s, ` : exercise.reps === null ? 'with ' : 'at '}
        {loadText(exercise, oneRepMax, increment)}
        {exercise.is_endurance && (
          <span className="muted"> · strength endurance, rest about 1 minute</span>
        )}
      </li>
    </ul>
  )
}
