import type { PlannedPlace } from '../api.ts'
import { showDate } from '../lib/format.ts'
import { useLoad } from '../lib/useLoad.ts'

interface EarlierLogFields extends PlannedPlace {
  program_id: number | null
  performed_on: string
}

interface Props<T> {
  place: PlannedPlace
  programId: number
  list: (exercise: string) => Promise<T[]>
  /** Whether a log is like what is planned now, which makes it a better comparison. */
  isAlike: (log: T) => boolean
  text: (log: T) => string
}

/** What was last lifted in this exercise, as a help to choose the weight. */
export function EarlierLog<T extends EarlierLogFields>(props: Props<T>) {
  const { place, programId, list, isAlike, text } = props
  // Without this, the workout still works, so errors aren't shown.
  const { data } = useLoad(place.exercise, () => list(place.exercise))
  const others = data?.filter(
    (log) =>
      !(log.program_id === programId && log.week === place.week && log.day === place.day),
  )
  // The API lists the newest first.
  const earlier = others?.find(isAlike) ?? others?.[0]
  if (!earlier) return null
  return (
    <p className="muted">
      Earlier: {text(earlier)}, {showDate(earlier.performed_on)}
    </p>
  )
}
