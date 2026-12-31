import type { Day, Intensity, PlannedExercise, RepRange } from '../api.ts'

/** The most reps in a heavy top set. Longer ones are volume top sets with dropsets. */
export const MAX_HEAVY_REPS = 5

/** The fewest reps in a strength endurance set. */
export const MIN_ENDURANCE_REPS = 15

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

/** Rounds a weight in kg to the nearest one that can be loaded, but never to nothing. */
export const roundWeight = (weight: number, increment: number) =>
  Math.max(1, Math.round(weight / increment)) * increment

/** The weight in kg at a percentage of the 1RM. */
const percentOf = (oneRepMax: number, percent: number, increment: number) =>
  roundWeight((oneRepMax * percent) / 100, increment)

/** A percentage of the 1RM, with the weight if the 1RM is known. */
export const percentText = (
  percent: number,
  oneRepMax: number | undefined,
  increment: number,
) =>
  oneRepMax === undefined
    ? `${percent}% of 1RM`
    : `${percentOf(oneRepMax, percent, increment)} kg (${percent}% of 1RM)`

/** How heavy the sets that aren't the top set are, in kg too if the 1RM is known. */
export function loadText(
  exercise: PlannedExercise,
  oneRepMax: number | undefined,
  increment: number,
): string {
  const percent = exercise.percent_of_one_rep_max
  const effort = percent === null ? '1–3 reps left' : percentText(percent, oneRepMax, increment)
  const drop = exercise.top_set?.backoff_drop_percent ?? null
  if (isVolumeTopSet(exercise)) return 'same weight as the top set'
  if (drop === null) return effort
  const weight = drop === 0 ? 'same weight as' : `${drop}% lighter than`
  const top = exercise.top_set?.percent_of_one_rep_max
  // Worked out from the top set's weight, like after logging it.
  const kilos =
    oneRepMax === undefined || top === undefined || drop === 0
      ? ''
      : ` (about ${lighterWeight(percentOf(oneRepMax, top, increment), drop, increment)} kg)`
  return `${weight} the top set${kilos}${percent === null ? `, ${effort}` : ''}`
}

/** The weight for sets that are lighter than a top set of `weight`, rounded to one that can be loaded. */
export const lighterWeight = (weight: number, dropPercent: number, increment: number) =>
  dropPercent === 0 ? weight : roundWeight(weight * (1 - dropPercent / 100), increment)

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
