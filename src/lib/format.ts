import type { Day, Intensity, PlannedExercise, RepRange } from '../api.ts'

/** The most reps in a heavy top set. Longer ones are volume top sets with dropsets. */
export const MAX_HEAVY_REPS = 5

export const INTENSITY_NAMES: Record<Intensity, string> = {
  light: 'Light',
  light_plus: 'Light+',
  moderate: 'Moderate',
  moderate_plus: 'Moderate+',
  heavy: 'Heavy',
  heavy_plus: 'Heavy+',
  max: 'Max',
}

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
export const shortDay = (day: Day) => capitalize(day).slice(0, 3)
export const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`
export const rangeText = ({ min, max }: RepRange) => (min === max ? `${min}` : `${min}–${max}`)

export const isVolumeTopSet = (exercise: PlannedExercise) =>
  (exercise.top_set?.reps ?? 0) > MAX_HEAVY_REPS

/** What the sets after a top set are called. */
export const setsAfterName = (exercise: PlannedExercise) =>
  isVolumeTopSet(exercise) ? 'dropset' : 'backoff set'

/** The reps to do in each set, such as `5` or `8–12`. */
export function repsText(exercise: PlannedExercise): string {
  if (exercise.reps !== null) return `${exercise.reps}`
  // Some older programs have only the suggested range.
  const range = exercise.flexible_reps ?? exercise.rep_range
  return range ? rangeText(range) : '?'
}

/** The sets that aren't the top set. More dropsets than planned are fine. */
export const setsText = (exercise: PlannedExercise) =>
  `${exercise.sets}${isVolumeTopSet(exercise) ? '+' : ''} × ${repsText(exercise)}`

export const repsLeftText = (rpe: number) => `${plural(10 - rpe, 'rep')} left`

/** How heavy the sets that aren't the top set are. */
export function loadText(exercise: PlannedExercise): string {
  const percent = exercise.percent_of_one_rep_max
  const effort = percent === null ? '1–3 reps left' : `${percent}% of 1RM`
  const drop = exercise.top_set?.backoff_drop_percent ?? null
  if (isVolumeTopSet(exercise)) return 'same weight as the top set'
  if (drop === null) return effort
  const weight = drop === 0 ? 'same weight as' : `${drop}% lighter than`
  return `${weight} the top set${percent === null ? `, ${effort}` : ''}`
}

/** The weight for sets that are lighter than a top set of `weight`, to half a kilo. */
export const lighterWeight = (weight: number, dropPercent: number) =>
  dropPercent === 0 ? weight : Math.round(weight * (1 - dropPercent / 100) * 2) / 2

/** Reads a number typed with a decimal point or comma. */
export function parseNumber(text: string): number | undefined {
  const cleaned = text.trim().replace(',', '.')
  return /^\d+(\.\d*)?$|^\.\d+$/.test(cleaned) ? Number(cleaned) : undefined
}

/** Compares names like the server does. */
export function sameName(a: string, b: string): boolean {
  const lookup = (name: string) => name.trim().split(/\s+/).join(' ').toLowerCase()
  return lookup(a) === lookup(b)
}

/** Shows a date without a time, which JavaScript reads as UTC. */
export const showDate = (date: string) =>
  new Date(date).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

/** Today's date where the user is, such as `2026-12-24`. */
export function today(now = new Date()): string {
  const pad = (number: number) => String(number).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
