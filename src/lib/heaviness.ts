import type { LiftAdherence, LiftHeaviness } from '../api.ts'
import { sameName } from './format.ts'

/** The names of the lifts in any of the weeks, each once. */
export const liftNames = (weeks: { exercise: string }[][]) =>
  weeks
    .flat()
    .map(({ exercise }) => exercise)
    .filter((name, index, all) => all.findIndex((other) => sameName(name, other)) === index)

/** The lifts that have a percentage in at least one week. */
export const liftsWithPercent = (weeks: LiftHeaviness[][]) =>
  liftNames(weeks.map((lifts) => lifts.filter(({ reps }) => reps > 0)))

const sum = <T>(items: T[], value: (item: T) => number) =>
  items.reduce((total, item) => total + value(item), 0)

const named = <T extends { exercise: string }>(lifts: T[], names: string[]) =>
  lifts.filter(({ exercise }) => names.some((name) => sameName(name, exercise)))

export type Heaviness = Omit<LiftHeaviness, 'exercise' | 'workouts'>

/** Adds up lifts, from one week or several. Every rep counts the same in the average. */
export function addHeaviness(lifts: Heaviness[]): Heaviness {
  const reps = sum(lifts, (lift) => lift.reps)
  return {
    reps,
    average_percent:
      reps === 0 ? null : sum(lifts, (lift) => (lift.average_percent ?? 0) * lift.reps) / reps,
    reps_at_80: sum(lifts, (lift) => lift.reps_at_80),
    reps_at_90: sum(lifts, (lift) => lift.reps_at_90),
    inol: sum(lifts, (lift) => lift.inol),
    sets_without_percent: sum(lifts, (lift) => lift.sets_without_percent),
    sets_without_one_rep_max: sum(lifts, (lift) => lift.sets_without_one_rep_max),
  }
}

/** The named lifts together, for each week. */
export const heavinessByWeek = (weeks: LiftHeaviness[][], names: string[]) =>
  weeks.map((lifts) => addHeaviness(named(lifts, names)))

/** A lift's average week. The numbers of the weeks count from 1. */
export function averageHeaviness(
  weeks: LiftHeaviness[][],
  name: string,
  numbers: number[],
): Heaviness {
  const total = addHeaviness(numbers.flatMap((number) => named(weeks[number - 1], [name])))
  const perWeek = (value: number) => value / Math.max(1, numbers.length)
  return {
    ...total,
    reps: perWeek(total.reps),
    reps_at_80: perWeek(total.reps_at_80),
    reps_at_90: perWeek(total.reps_at_90),
    inol: perWeek(total.inol),
  }
}

/** The numbers of the weeks, counted from 1, with any sets. */
export const weeksWithSets = (weeks: LiftHeaviness[][]) =>
  weeks.flatMap((lifts, index) => {
    const { reps, sets_without_percent, sets_without_one_rep_max } = addHeaviness(lifts)
    return reps + sets_without_percent + sets_without_one_rep_max > 0 ? [index + 1] : []
  })

export type AdherenceTotal = Omit<LiftAdherence, 'exercise'>

/** Adds up lifts, from one week or several. Every logged RPE counts the same. */
export function addAdherence(lifts: AdherenceTotal[]): AdherenceTotal {
  const count = sum(lifts, (lift) => lift.rpe_count)
  return {
    planned_sets: sum(lifts, (lift) => lift.planned_sets),
    sets_done: sum(lifts, (lift) => lift.sets_done),
    extra_sets: sum(lifts, (lift) => lift.extra_sets),
    sets_not_logged: sum(lifts, (lift) => lift.sets_not_logged),
    rpe_difference:
      count === 0
        ? null
        : sum(lifts, (lift) => (lift.rpe_difference ?? 0) * lift.rpe_count) / count,
    rpe_count: count,
  }
}

/** The named lifts together, in the given weeks. */
export const adherenceOf = (weeks: LiftAdherence[][], names: string[]) =>
  addAdherence(weeks.flatMap((lifts) => named(lifts, names)))

/** The share of planned sets that were done, or `undefined` if none were planned. */
export const shareDone = ({ planned_sets, sets_done }: AdherenceTotal) =>
  planned_sets === 0 ? undefined : Math.round((100 * sets_done) / planned_sets)

/** A difference with its sign, such as `+0.5`. */
export function signed(difference: number) {
  const rounded = Math.round(difference * 10) / 10
  if (rounded === 0) return '0'
  return rounded > 0 ? `+${rounded}` : `−${-rounded}`
}
