import type { Day, PlannedPlace, Program, ProgramWithLogs, Workout } from '../api.ts'
import { sameName } from './format.ts'

/** The log of one planned exercise, if it has one. */
export const findLog = <T extends PlannedPlace>(
  logs: T[],
  week: number,
  day: Day,
  exercise: string,
): T | undefined =>
  logs.find((log) => log.week === week && log.day === day && sameName(log.exercise, exercise))

/** How many of a workout's exercises are logged. Those with a top set need only that. */
export const countLogged = (
  { topSets, regularSets }: Pick<ProgramWithLogs, 'topSets' | 'regularSets'>,
  week: number,
  workout: Workout,
): number =>
  workout.exercises.filter((exercise) =>
    exercise.top_set
      ? findLog(topSets, week, workout.day, exercise.name)
      : findLog(regularSets, week, workout.day, exercise.name),
  ).length

export interface WorkoutPlace {
  week: number
  day: Day
}

/**
 * The workout to do next: the last one with a log if it isn't finished, or else the
 * one after it. Skipped workouts before it don't matter. `undefined` when the last
 * workout is finished.
 */
export function nextWorkout(
  program: Program,
  logs: Pick<ProgramWithLogs, 'topSets' | 'regularSets'>,
): WorkoutPlace | undefined {
  const workouts = program.weeks.flatMap((week, index) =>
    week.workouts.map((workout) => {
      const logged = countLogged(logs, index + 1, workout)
      return { week: index + 1, day: workout.day, logged, total: workout.exercises.length }
    }),
  )
  const last = workouts.findLastIndex((workout) => workout.logged > 0)
  const isUnfinished = last >= 0 && workouts[last].logged < workouts[last].total
  const next = workouts[isUnfinished ? last : last + 1]
  return next && { week: next.week, day: next.day }
}
