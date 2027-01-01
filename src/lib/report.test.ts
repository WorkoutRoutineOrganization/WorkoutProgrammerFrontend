import { expect, test } from 'vitest'
import type { BlockReport, LiftReport } from '../api.ts'
import { cautions, changeText, effortAnswer, reading, resultAnswer, workAnswer } from './report.ts'

const work = {
  planned_sets: 40,
  sets_done: 36,
  extra_sets: 0,
  sets_not_logged: 0,
  volume_percent: null,
  weights_compared: 0,
  lighter: 0,
  rpe_difference: null,
  rpe_count: 0,
  harder: 0,
  easier: 0,
}

const block = (changes: Partial<BlockReport>): BlockReport => ({
  ...work,
  number: 1,
  first_week: 1,
  last_week: 4,
  is_finished: true,
  workouts: 8,
  missed_workouts: [],
  is_followed: true,
  effort: 'as_planned',
  result: 'up',
  lifts: [],
  ...changes,
})

const lift = (
  change_percent: number | null,
  outcome: 'up' | 'unclear' | 'down' | null,
  changes: Partial<LiftReport> = {},
): LiftReport => ({
  ...work,
  exercise: 'Back squat',
  is_one_rep_max_newer: false,
  strength: {
    weeks: [],
    first_kg: null,
    last_kg: null,
    change_percent,
    outcome,
    is_other_reps: false,
  },
  ...changes,
})

test('says what was done', () => {
  expect(workAnswer(block({}))).toEqual({
    title: '90% done',
    details: ['36 of 40 planned sets.', 'All 8 workouts have a log.'],
  })
  const missed = ([1, 2, 3, 4, 5] as const).map((week) => ({ week, day: 'friday' as const }))
  const { details } = workAnswer(
    block({ missed_workouts: missed, volume_percent: 81.6, weights_compared: 9, lighter: 2 }),
  )
  expect(details).toContain(
    '5 of 8 workouts without a log: week 1 Fri, week 2 Fri, week 3 Fri, week 4 Fri, 1 more.',
  )
  expect(details).toContain('82% of the planned weight lifted, over all sets and reps.')
  expect(details).toContain('Lighter than planned in 2 of 9 logs.')
})

test('shows hard and easy sets that cancel out', () => {
  const { title, details } = effortAnswer(
    block({ rpe_difference: 0, rpe_count: 6, harder: 2, easier: 2 }),
  )
  expect(title).toBe('About as planned')
  expect(details[1]).toBe('Off by 1 or more: 2 too hard, 2 too easy.')
})

test('counts the lifts behind the result', () => {
  const lifts = [lift(6, 'up'), lift(1, 'unclear'), lift(null, null), { ...lift(0, null), strength: null }]
  expect(resultAnswer(block({ lifts })).details).toEqual([
    'Estimated 1RM: 1 lift up, 1 lift unclear.',
    '1 lift with fewer than 4 weeks of estimates.',
    '1 lift without a top set to estimate from.',
  ])
})

test("doesn't blame a plan that wasn't followed", () => {
  for (const result of ['down', 'unclear', 'mixed', 'unknown'] as const)
    expect(reading(block({ is_followed: false, result })).title).toBe(
      'Too little was done to judge the plan',
    )
  expect(reading(block({ is_followed: false, result: 'up' })).title).toBe(
    'You got stronger with less than planned',
  )
})

test('suggests rest before a new plan when a hard block made a lifter weaker', () => {
  expect(reading(block({ result: 'down', effort: 'harder' })).text).toContain('easier week')
  expect(reading(block({ result: 'down' })).text).toContain('change something')
})

test('shows how sure a change is', () => {
  expect(changeText(lift(6.24, 'up'))).toBe('+6.2%')
  expect(changeText(lift(-2, 'unclear'))).toBe('−2%, unclear')
  expect(changeText(lift(null, null))).toBe('Too early')
  expect(changeText({ ...lift(0, null), strength: null })).toBe('–')
})

test('warns about a newer 1RM only where it is used', () => {
  const newer = lift(6, 'up', { is_one_rep_max_newer: true })
  expect(cautions([newer])).toEqual([])
  expect(cautions([{ ...newer, volume_percent: 70 }, lift(1, 'unclear')])).toEqual([
    { lifts: ['Back squat'], text: expect.stringContaining('1RM') },
  ])
})

test("doesn't judge the first weeks of a block", () => {
  const early = block({ is_finished: false, is_followed: false, result: 'unknown' })
  expect(reading(early).title).toBe('Too early to say')
})
