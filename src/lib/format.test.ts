import { expect, test } from 'vitest'
import type { PlannedExercise } from '../api.ts'
import {
  lighterWeight,
  loadText,
  parseNumber,
  roundWeight,
  sameName,
  setsText,
  today,
} from './format.ts'

const exercise = (fields: Partial<PlannedExercise>): PlannedExercise => ({
  name: 'Back squat',
  sets: 4,
  reps: 3,
  percent_of_one_rep_max: 84,
  ...fields,
})
const topSet = (reps: number, drop: number | null) => ({
  reps,
  rpe: 8,
  percent_of_one_rep_max: 93,
  backoff_drop_percent: drop,
})

test('regular sets are a percentage of the 1RM', () => {
  expect(setsText(exercise({}))).toBe('4 × 3')
  expect(loadText(exercise({}), undefined, 0.5)).toBe('84% of 1RM')
})

test('sets without exact reps go by effort', () => {
  const flexible = exercise({
    reps: null,
    percent_of_one_rep_max: null,
    flexible_reps: { min: 8, max: 12 },
  })
  expect(setsText(flexible)).toBe('4 × 8–12')
  expect(loadText(flexible, undefined, 0.5)).toBe('1–3 reps left')
  expect(loadText({ ...flexible, top_set: topSet(5, 12) }, undefined, 0.5)).toBe(
    '12% lighter than the top set, 1–3 reps left',
  )
})

test('older programs have only the suggested range', () => {
  const old = exercise({ reps: null, rep_range: { min: 8, max: 20 } })
  expect(setsText(old)).toBe('4 × 8–20')
})

test('backoff sets are lighter than the top set, and dropsets are not', () => {
  expect(loadText(exercise({ top_set: topSet(1, 10) }), undefined, 0.5)).toBe('10% lighter than the top set')
  expect(loadText(exercise({ top_set: topSet(1, 0) }), undefined, 0.5)).toBe('same weight as the top set')
  expect(setsText(exercise({ top_set: topSet(8, 0), reps: 5 }))).toBe('4+ × 5')
})

test('a known 1RM adds the weight', () => {
  expect(loadText(exercise({}), 150, 0.5)).toBe('126 kg (84% of 1RM)')
  const heavy = exercise({ top_set: topSet(1, 10) })
  // 10% below the top set's 139.5 kg, not 84% of the 1RM.
  expect(loadText(heavy, 150, 0.5)).toBe('10% lighter than the top set (about 125.5 kg)')
  const flexible = { ...heavy, reps: null, percent_of_one_rep_max: null }
  expect(loadText(flexible, 150, 0.5)).toBe(
    '10% lighter than the top set (about 125.5 kg), 1–3 reps left',
  )
  expect(loadText({ ...flexible, top_set: null }, 150, 0.5)).toBe('1–3 reps left')
  expect(loadText(exercise({ top_set: topSet(1, 0) }), 150, 0.5)).toBe('same weight as the top set')
})

test('backoff weights are rounded to half a kilo', () => {
  expect(lighterWeight(142.5, 10, 0.5)).toBe(128.5)
  expect(lighterWeight(101.25, 0, 0.5)).toBe(101.25)
})

test('weights are rounded to the smallest step', () => {
  expect([0.5, 1, 1.25, 2, 2.5, 5].map((step) => roundWeight(139.4, step))).toEqual([
    139.5, 139, 140, 140, 140, 140,
  ])
  expect(roundWeight(1.8, 5)).toBe(5)
  const heavy = exercise({ top_set: topSet(1, 10) })
  // 10% below the rounded top set of 140 kg.
  expect(loadText(heavy, 150, 2.5)).toBe('10% lighter than the top set (about 125 kg)')
  // A logged weight is kept as it is when there is no drop.
  expect(lighterWeight(101.25, 0, 5)).toBe(101.25)
})

test('weights can have a decimal comma', () => {
  expect(parseNumber('142,5')).toBe(142.5)
  expect(parseNumber(' 80 ')).toBe(80)
  expect(parseNumber('0')).toBe(0)
  for (const text of ['', '1,000.5', '-5', '80kg', '1e3']) expect(parseNumber(text)).toBeUndefined()
})

test('names are compared without case or extra spaces', () => {
  expect(sameName(' back  Squat', 'Back squat')).toBe(true)
  expect(sameName('Squat', 'Back squat')).toBe(false)
})

test('today is the date where the user is', () => {
  expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
})
