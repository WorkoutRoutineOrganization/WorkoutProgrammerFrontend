import { expect, test } from 'vitest'
import type { Coverage, Muscle, SetCounts, WeeksCoverage } from '../api.ts'
import { MUSCLES, averageWeek, ringStep, setsNumber, shade, untrained, weeksWithSets } from './coverage.ts'

const counts = (sets: number): SetCounts => ({
  sets,
  max_strength: sets,
  max_power: 0,
  hypertrophy: 0,
  strength_endurance: 0,
  other: 0,
})

const week = (quads: number): Coverage => ({
  total: counts(quads),
  muscles: Object.fromEntries(
    MUSCLES.map((muscle) => [muscle, counts(muscle === 'quads' ? quads : 0)]),
  ) as Record<Muscle, SetCounts>,
})

const coverage: WeeksCoverage = { weeks: [week(4), week(0), week(9)], not_counted: [] }

test('averages only the chosen weeks', () => {
  expect(weeksWithSets(coverage)).toEqual([1, 3])
  const average = averageWeek(coverage, [1, 3])
  expect(average.muscles.quads.max_strength).toBe(6.5)
  expect(average.total.sets).toBe(6.5)
  expect(untrained(average)).not.toContain('quads')
  expect(untrained(average)).toHaveLength(MUSCLES.length - 1)
})

test('shades follow the number of sets', () => {
  expect([0, 0.5, 4.5, 5, 9.5, 10].map(shade)).toEqual([0, 1, 1, 2, 2, 3])
  expect([4, 2.5, 10 / 3].map(setsNumber)).toEqual(['4', '2.5', '3.3'])
})

test('the rings of a chart fit the highest number', () => {
  expect([0, 2, 6.5, 8, 23.8, 230].map((highest) => ringStep(highest, 4))).toEqual([
    0.5, 0.5, 2, 2, 10, 58,
  ])
})
