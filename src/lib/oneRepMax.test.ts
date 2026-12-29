import { expect, test } from 'vitest'
import type { PlannedExercise, Program } from '../api.ts'
import { findMax, liftsWithPercents } from './oneRepMax.ts'

test('a 1RM is found by name without case', () => {
  const maxes = [{ exercise: 'Back squat', weight_kg: 150, updated_at: '' }]
  expect(findMax(maxes, 'back  Squat')).toBe(150)
  expect(findMax(maxes, 'Front squat')).toBeUndefined()
  expect(findMax(undefined, 'Back squat')).toBeUndefined()
})

test('only exercises with a percentage in some week need a 1RM', () => {
  const plan = (name: string, percent: number | null): PlannedExercise => ({
    name,
    sets: 4,
    reps: percent === null ? null : 3,
    percent_of_one_rep_max: percent,
  })
  const topSet = { reps: 5, rpe: 8, percent_of_one_rep_max: 84, backoff_drop_percent: 12 }
  const week = (...exercises: PlannedExercise[]) => ({
    intensity: 'moderate' as const,
    volume: 'high' as const,
    workouts: [{ day: 'monday' as const, exercises }],
  })
  const program: Program = {
    weeks: [
      week(plan('Curl', null), plan('Back squat', null), plan('Snatch', 70)),
      week(
        plan('Curl', null),
        plan('back squat', 84),
        plan('Snatch', 70),
        { ...plan('Bench press', null), top_set: topSet },
      ),
    ],
  }
  expect(liftsWithPercents(program)).toEqual(['Snatch', 'back squat', 'Bench press'])
})
