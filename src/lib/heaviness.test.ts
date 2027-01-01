import { expect, test } from 'vitest'
import type { LiftAdherence, LiftHeaviness } from '../api.ts'
import {
  adherenceOf,
  averageHeaviness,
  heavinessByWeek,
  liftsWithPercent,
  shareDone,
  signed,
  weeksWithSets,
} from './heaviness.ts'

const lift = (exercise: string, reps: number, percent: number): LiftHeaviness => ({
  exercise,
  reps,
  average_percent: reps === 0 ? null : percent,
  reps_at_80: percent >= 80 ? reps : 0,
  reps_at_90: percent >= 90 ? reps : 0,
  inol: reps / (100 - percent),
  workouts: [],
  sets_without_percent: reps === 0 ? 3 : 0,
  sets_without_one_rep_max: 0,
})

const weeks = [
  [lift('Snatch', 10, 90), lift('Curl', 0, 0)],
  [lift('snatch', 30, 70), lift('Squat', 20, 80), lift('Curl', 0, 0)],
  [],
]

test('the average percentage follows the reps, and the rest is for each week', () => {
  const snatch = averageHeaviness(weeks, 'Snatch', [1, 2])
  expect(snatch.average_percent).toBe(75)
  expect(snatch.reps_at_80).toBe(5)
  expect(snatch.inol).toBe(1)
  expect(averageHeaviness(weeks, 'Snatch', [3]).average_percent).toBeNull()
})

test('lifts without any percentage are left out of the comparison', () => {
  const names = liftsWithPercent(weeks)
  expect(names).toEqual(['Snatch', 'Squat'])
  const [first, second, third] = heavinessByWeek(weeks, names)
  expect(first.sets_without_percent).toBe(0)
  expect(second.inol).toBe(2)
  expect(third.average_percent).toBeNull()
  expect(weeksWithSets(weeks)).toEqual([1, 2])
})

const compared = (
  exercise: string,
  planned_sets: number,
  sets_done: number,
  rpe_difference: number | null,
  rpe_count: number,
): LiftAdherence => ({
  exercise,
  planned_sets,
  sets_done,
  extra_sets: 0,
  sets_not_logged: 0,
  rpe_difference,
  rpe_count,
})

test('every logged RPE counts the same', () => {
  const weeks = [
    [compared('Squat', 10, 8, 1, 3), compared('Curl', 3, 0, null, 0)],
    [compared('Squat', 10, 10, 0, 1)],
  ]
  expect(adherenceOf(weeks, ['Squat', 'Curl']).rpe_difference).toBe(0.75)
  expect(shareDone(adherenceOf(weeks, ['Squat']))).toBe(90)
  expect(adherenceOf(weeks, ['Curl']).rpe_difference).toBeNull()
  expect(shareDone(adherenceOf(weeks, []))).toBeUndefined()
})

test('differences have a sign', () => {
  expect([0.52, -1, 0, -0.04].map(signed)).toEqual(['+0.5', '−1', '0', '0'])
})
