import type { OneRepMax, PlannedExercise, Program } from '../api.ts'
import { sameName } from './format.ts'

/** The 1RM in kg that was entered for an exercise, if any. */
export const findMax = (maxes: OneRepMax[] | undefined, exercise: string): number | undefined =>
  maxes?.find((max) => sameName(max.exercise, exercise))?.weight_kg

const hasPercent = (exercise: PlannedExercise) =>
  Boolean(exercise.top_set) || exercise.percent_of_one_rep_max !== null

/**
 * The names of a program's exercises that have a percentage in any week. The others
 * only go by reps left, so a 1RM wouldn't change anything for them.
 */
export function liftsWithPercents(program: Program): string[] {
  const names: string[] = []
  for (const { workouts } of program.weeks) {
    for (const exercise of workouts.flatMap((workout) => workout.exercises)) {
      if (hasPercent(exercise) && !names.some((name) => sameName(name, exercise.name))) {
        names.push(exercise.name)
      }
    }
  }
  return names
}
