import type { RegularSetLog, TopSetLog } from '../api.ts'
import { plural } from './format.ts'

/** What was lifted, such as `4 × 5 at 100 kg, last set 4 reps, RPE 9`. */
export function regularSetsText(log: RegularSetLog): string {
  const weight = log.weight_kg === 0 ? 'bodyweight' : `${log.weight_kg} kg`
  const last = [
    log.last_set_reps !== null && plural(log.last_set_reps, 'rep'),
    log.last_set_rpe !== null && `RPE ${log.last_set_rpe}`,
  ].filter(Boolean)
  return `${log.sets_done} × ${log.reps} at ${weight}${last.length > 0 ? `, last set ${last.join(', ')}` : ''}`
}

/** What was lifted, with the sets after it once those are logged. */
export function topSetText(log: TopSetLog): string {
  const after =
    log.dropsets_done !== null
      ? `, then ${plural(log.dropsets_done, 'dropset')} of ${log.dropset_reps}`
      : log.backoff_sets_done !== null
        ? `, then ${plural(log.backoff_sets_done, 'backoff set')}`
        : ''
  return `${log.weight_kg} kg × ${log.reps} at RPE ${log.rpe}${after}`
}

/** The 1RM that a top set points to. */
export function estimateText(log: TopSetLog): string {
  const estimate = log.estimated_one_rep_max_kg
  return estimate === null ? 'No 1RM estimate from this set' : `Estimated 1RM: about ${estimate} kg`
}
