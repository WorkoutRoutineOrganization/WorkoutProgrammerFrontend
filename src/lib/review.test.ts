import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { ReviewComment } from '../api.ts'
import { keepGoal, keptGoal, moveGoal, sortComments } from './review.ts'

beforeEach(() => {
  const items = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => items.set(key, value),
    removeItem: (key: string) => items.delete(key),
  })
})
afterEach(() => vi.unstubAllGlobals())

const comment = (title: string, kind: ReviewComment['kind']): ReviewComment => ({
  topic: 'order',
  kind,
  title,
  text: '',
  basis: 'coach',
  sources: [],
})

test('separates questions from what fits, in the same order', () => {
  const comments = [comment('a', 'fits'), comment('b', 'question'), comment('c', 'fits')]
  const { questions, fits } = sortComments(comments)
  expect(questions.map(({ title }) => title)).toEqual(['b'])
  expect(fits.map(({ title }) => title)).toEqual(['a', 'c'])
})

test('remembers a goal for each program until it is cleared', () => {
  keepGoal('1', 'hypertrophy')
  expect(keptGoal('1')).toBe('hypertrophy')
  expect(keptGoal('2')).toBeUndefined()
  keepGoal('1')
  expect(keptGoal('1')).toBeUndefined()
})

test('a saved program gets the goal of its draft', () => {
  keepGoal('draft:new', 'weightlifting')
  moveGoal('draft:new', '7')
  expect(keptGoal('7')).toBe('weightlifting')
  expect(keptGoal('draft:new')).toBeUndefined()
})

test('a draft without a goal leaves the one of its program', () => {
  keepGoal('7', 'strength')
  moveGoal('draft:block', '7')
  expect(keptGoal('7')).toBe('strength')
})

test('ignores unknown goals and storage that is turned off', () => {
  localStorage.setItem('review-goal:1', 'running')
  expect(keptGoal('1')).toBeUndefined()
  vi.stubGlobal('localStorage', undefined)
  expect(keptGoal('1')).toBeUndefined()
  expect(() => keepGoal('1', 'strength')).not.toThrow()
})
