import { expect, test } from 'vitest'
import type { Drill } from '../api.ts'
import { doseText, drillMinutes, onTrainingDays } from './mobility.ts'

const hold: Drill = {
  position: 'ankles',
  step: 'assisted',
  name: 'Lunge',
  cue: '',
  sets: 2,
  reps: null,
  seconds_per_set: 60,
  per_side: true,
}
const slow: Drill = { ...hold, sets: 3, reps: 8, seconds_per_set: 32, per_side: false }

test('says how much to do', () => {
  expect(doseText(2, hold)).toBe('2 × 60 s per side')
  expect(doseText(1, slow)).toBe('1 × 8 slow reps')
})

test('counts both sides in how long drills take', () => {
  expect(drillMinutes([hold])).toBe(4)
  expect(drillMinutes([hold, slow])).toBe(6)
})

test('leaves out days without exercises', () => {
  const plan = { position: 'ankles' as const, step: 'loaded' as const }
  expect(
    onTrainingDays([{ ...plan, days: ['friday', 'monday', 'sunday'] }], [
      { days: ['monday'] },
      { days: ['friday', 'monday'] },
    ]),
  ).toEqual([{ ...plan, days: ['monday', 'friday'] }])
})
