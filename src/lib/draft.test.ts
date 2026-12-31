import { expect, test } from 'vitest'
import type { ProgramSettings } from '../api.ts'
import {
  copySettings,
  newDraft,
  newExercise,
  toSettings,
  toggleDay,
  withEndurance,
  withMethod,
  withTopSetReps,
} from './draft.ts'

test('a new day copies the top set of the closest day before it', () => {
  const exercise = {
    ...newExercise(),
    days: ['monday' as const, 'friday' as const],
    topSets: { monday: { reps: 1 }, friday: { reps: 5 } },
  }
  const changed = toggleDay(exercise, 'wednesday')
  expect(changed.days).toEqual(['monday', 'wednesday', 'friday'])
  expect(changed.topSets.wednesday).toEqual({ reps: 1 })
})

test('a day that is cleared keeps its top set but does not send it', () => {
  const exercise = { ...newExercise(), days: ['monday' as const], topSets: { monday: { reps: 1 } } }
  const cleared = toggleDay(exercise, 'monday')
  expect(
    toSettings({ ...newDraft(), exercises: [cleared] }).exercises[0].top_sets,
  ).toEqual({})
  expect(toggleDay(cleared, 'monday').topSets.monday).toEqual({ reps: 1 })
})

test('a volume top set drops the choices it cannot have', () => {
  const heavy = { reps: 5, backoff_sets: 3, backoff_reps: 5, backoff_drop_percent: 0 }
  expect(withTopSetReps(heavy, 8)).toEqual({ reps: 8, backoff_sets: 3 })
  expect(withTopSetReps(heavy, 3)).toEqual({ ...heavy, reps: 3 })
})

test('copied settings are sent as they were', () => {
  const settings: ProgramSettings = {
    weeks: [{ intensity: 'heavy', volume: 'low' }],
    exercises: [
      { name: 'Back squat', days: ['monday'], reps: 5, top_sets: { monday: { reps: 3 } } },
    ],
  }
  const { draft, notes } = copySettings(settings)
  expect(toSettings(draft)).toEqual(settings)
  expect(notes).toEqual([])
})

test('a copy keeps the mobility, but not on days without exercises', () => {
  const settings: ProgramSettings = {
    weeks: [{ intensity: 'heavy', volume: 'low' }],
    exercises: [{ name: 'Back squat', days: ['monday', 'friday'], top_sets: {} }],
    mobility: [{ position: 'ankles', step: 'loaded', days: ['monday', 'friday'] }],
  }
  const { draft } = copySettings(settings)
  expect(toSettings(draft)).toEqual(settings)
  const exercises = [toggleDay(draft.exercises[0], 'friday')]
  expect(toSettings({ ...draft, exercises }).mobility?.[0].days).toEqual(['monday'])
})

test('max weeks become Heavy+', () => {
  const { draft, notes } = copySettings({
    weeks: [{ intensity: 'max', volume: 'high' }],
    exercises: [],
  })
  expect(draft.weeks).toEqual([{ intensity: 'heavy_plus', volume: 'high' }])
  expect(notes).toHaveLength(1)
})

// The API refuses the fields that older versions used, so they must not be sent.
test('one top set for all days is given to each day', () => {
  const old = {
    weeks: [{ intensity: 'heavy', volume: 'low' }],
    exercises: [{ name: 'Snatch', days: ['monday', 'friday'], top_set: true, top_set_reps: 2 }],
  } as unknown as ProgramSettings
  expect(toSettings(copySettings(old).draft).exercises[0]).toEqual({
    name: 'Snatch',
    days: ['monday', 'friday'],
    reps: undefined,
    top_sets: { monday: { reps: 2 }, friday: { reps: 2 } },
  })
})

test('top sets that differ by week become auto', () => {
  const old = {
    weeks: [
      { intensity: 'heavy', volume: 'low', top_set_reps: 1 },
      { intensity: 'heavy', volume: 'low', top_set_reps: 3 },
    ],
    exercises: [{ name: 'Snatch', days: ['monday'], top_set: true }],
  } as unknown as ProgramSettings
  const { draft, notes } = copySettings(old)
  expect(draft.weeks[0]).toEqual({ intensity: 'heavy', volume: 'low' })
  expect(draft.exercises[0].topSets).toEqual({ monday: { reps: undefined } })
  expect(notes).toHaveLength(1)
})

test('emerging strategies sends one week with top sets', () => {
  const draft = {
    ...newDraft(),
    weeks: [
      { intensity: 'light' as const, volume: 'high' as const },
      { intensity: 'heavy' as const, volume: 'low' as const },
    ],
  }
  const emerging = withMethod(draft, 'emerging_strategies')
  expect(toSettings(emerging)).toMatchObject({
    method: 'emerging_strategies',
    weeks: [{ intensity: 'moderate', volume: 'high' }],
  })
  expect(toSettings(withMethod(emerging, 'planned_weeks')).weeks).toHaveLength(2)
})

test('a copy keeps the method', () => {
  const settings: ProgramSettings = {
    method: 'emerging_strategies',
    weeks: [{ intensity: 'heavy', volume: 'low' }],
    exercises: [],
  }
  expect(toSettings(copySettings(settings).draft)).toEqual(settings)
})

test('strength endurance replaces the top set of its day', () => {
  const exercise = {
    ...newExercise(),
    days: ['monday' as const, 'friday' as const],
    topSets: { monday: { reps: 8 }, friday: { reps: 8 } },
  }
  const changed = withEndurance(exercise, 'friday', true)
  const { exercises } = toSettings({ ...newDraft(), exercises: [changed] })
  expect(exercises[0].top_sets).toEqual({ monday: { reps: 8 } })
  expect(exercises[0].endurance_days).toEqual(['friday'])

  const { draft } = copySettings({ weeks: [], exercises })
  expect(toSettings(draft).exercises).toEqual(exercises)
})

test('a new day copies strength endurance, and a cleared one is not sent', () => {
  const exercise = withEndurance({ ...newExercise(), days: ['monday'] }, 'monday', true)
  const both = toggleDay(exercise, 'friday')
  expect(both.enduranceDays).toEqual(['monday', 'friday'])
  const cleared = toggleDay(both, 'monday')
  const { exercises } = toSettings({ ...newDraft(), exercises: [cleared] })
  expect(exercises[0].endurance_days).toEqual(['friday'])
})
