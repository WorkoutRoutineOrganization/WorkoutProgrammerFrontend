import { expect, test } from 'vitest'
import type { LiftState, LiftWeek, Progress } from '../api.ts'
import { byBlock, chartRange, suggestionText } from './emerging.ts'

const lift = (exercise: string, state: LiftState) => ({ exercise, state, weeks: [] })

const progress = (changes: Partial<Progress>): Progress => ({
  block: { number: 1, phase: 'development' },
  block_weeks: 6,
  easier_weeks: 0,
  suggested_easier_weeks: 2,
  suggestion: 'repeat',
  lifts: [],
  ...changes,
})

test('says which lifts still go up', () => {
  const lifts = [lift('Squat', 'progressing'), lift('Bench', 'stalled')]
  expect(suggestionText(progress({ lifts })).reason).toBe('Bench stalled, but Squat still goes up.')
})

test('says how many logged weeks are needed', () => {
  const { reason } = suggestionText(progress({ lifts: [lift('Squat', 'too_early')] }))
  expect(reason).toContain('5 logged weeks')
})

test('tells the first easier week from the next', () => {
  const lifts = [lift('Squat', 'stalled')]
  const first = progress({ suggestion: 'easier_week', lifts })
  expect(suggestionText(first).title).toBe('Take an easier week')
  const next = { ...first, block: { number: 1, phase: 'easier' as const }, easier_weeks: 1 }
  expect(suggestionText(next)).toEqual({
    title: 'Take another easier week',
    reason: 'You did 1 of 2 that suit a block of 6 weeks.',
  })
})

test('blocks are not connected', () => {
  const week = (week: number, block: number): LiftWeek => ({
    week,
    block,
    estimated_one_rep_max_kg: 100,
  })
  const weeks = [week(1, 1), week(3, 1), week(5, 2)]
  expect(byBlock(weeks)).toEqual([[weeks[0], weeks[1]], [weeks[2]]])
})

test('small changes stay small in a chart', () => {
  expect(chartRange([200])).toEqual([190, 210])
  expect(chartRange([100, 200])).toEqual([100, 200])
})
