import type { PlannedExercise } from '../api.ts'
import {
  isVolumeTopSet,
  loadText,
  repsLeftText,
  setsAfterName,
  setsText,
} from '../lib/format.ts'

/** What the program says to do for one exercise. */
export function PlannedSets({ exercise }: { exercise: PlannedExercise }) {
  const top = exercise.top_set
  return (
    <ul className="planned-sets">
      {top && (
        <li>
          <strong>1 × {top.reps}</strong> {isVolumeTopSet(exercise) ? 'volume topset' : 'top set'} at
          RPE {top.rpe} ({repsLeftText(top.rpe)}), about {top.percent_of_one_rep_max}% of 1RM
        </li>
      )}
      <li>
        <strong>{setsText(exercise)}</strong> {top ? `${setsAfterName(exercise)}s, ` : exercise.reps === null ? 'with ' : 'at '}
        {loadText(exercise)}
      </li>
    </ul>
  )
}
