import { expect, test } from 'vitest'
import type { Day, PlannedExercise, Program, RegularSetLog } from '../api.ts'
import { nextWorkout } from './progress.ts'

const exercise = (name: string): PlannedExercise => ({
  name,
  sets: 3,
  reps: 5,
  percent_of_one_rep_max: 70,
})
const week = {
  intensity: 'moderate' as const,
  volume: 'low' as const,
  workouts: [
    { day: 'monday' as const, exercises: [exercise('Squat'), exercise('Bench')] },
    { day: 'friday' as const, exercises: [exercise('Squat')] },
  ],
}
const program: Program = { weeks: [week, week] }

function next(...logged: [week: number, day: Day, exercise: string][]) {
  const regularSets = logged.map(([week, day, exercise]) => ({ week, day, exercise }))
  return nextWorkout(program, { topSets: [], regularSets: regularSets as RegularSetLog[] })
}

test('starts with the first workout', () => {
  expect(next()).toEqual({ week: 1, day: 'monday' })
})

test('stays on a workout until all of it is logged', () => {
  expect(next([1, 'monday', 'squat'])).toEqual({ week: 1, day: 'monday' })
  expect(next([1, 'monday', 'squat'], [1, 'monday', 'Bench'])).toEqual({ week: 1, day: 'friday' })
})

test('goes past skipped workouts', () => {
  expect(next([1, 'friday', 'Squat'])).toEqual({ week: 2, day: 'monday' })
})

test('ends after the last workout', () => {
  expect(next([2, 'friday', 'Squat'])).toBeUndefined()
})
