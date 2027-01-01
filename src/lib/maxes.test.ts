import { expect, test } from 'vitest'
import type { ComparedTest, LiftRatio } from '../api.ts'
import { showDate } from './format.ts'
import { accuracyTexts, changeText, comparisonText, ratioDetail } from './maxes.ts'

const tested = (performed_on: string, weight_kg: number): ComparedTest => ({
  id: 1,
  exercise: 'Snatch',
  performed_on,
  weight_kg,
  estimate: null,
  difference_percent: null,
})

test('a change is only called one when it is bigger than tests usually vary', () => {
  const first = tested('2026-06-01', 100)
  const date = showDate('2026-06-01')
  expect(changeText([first])).toContain('again later')
  expect(changeText([first, tested('2026-12-01', 110)])).toBe(`Up 10 kg (10%) since ${date}.`)
  expect(changeText([first, tested('2026-12-01', 92.5)])).toBe(`Down 7.5 kg (7.5%) since ${date}.`)
  expect(changeText([first, tested('2026-12-01', 104)])).toContain('may not be a real change')
  expect(changeText([first, tested('2026-12-01', 100)])).toBe(`The same as on ${date}.`)
})

test('an estimate is described by how it missed the test', () => {
  const estimate = { exercise: 'Snatch', weight_kg: 95, sets: 3, performed_on: '2026-11-20' }
  const first = tested('2026-12-01', 100)
  expect(comparisonText(first)).toContain('No usable top set')
  expect(comparisonText({ ...first, estimate, difference_percent: -5 })).toBe(
    'Estimate: 95 kg, 5% too low',
  )
  expect(comparisonText({ ...first, estimate, difference_percent: 0 })).toContain('the same')
})

test('a few tests are too few to judge the estimates', () => {
  const accuracy = { average_error_percent: 4, average_difference_percent: -2.5 }
  expect(accuracyTexts(null).title).toBe('Nothing to compare yet')
  expect(accuracyTexts({ ...accuracy, tests: 4 }).detail).toContain('too few')
  expect(accuracyTexts({ ...accuracy, tests: 5 })).toEqual({
    title: '4% off on average',
    detail: 'From 5 tests. They were 2.5% too low when those above and below cancel out.',
  })
})

test('a ratio says what is missing or how old it is', () => {
  const ratio: LiftRatio = {
    lift: 'Snatch',
    compared_with: 'Clean and jerk',
    percent: null,
    lift_test: null,
    compared_with_test: null,
    days_apart: null,
    reference: { men_percent: 80, women_percent: 82, athletes: 2994, group: '', source: '' },
  }
  expect(ratioDetail(ratio)).toBe('Not tested yet: snatch and clean and jerk.')
  const both = {
    ...ratio,
    lift_test: tested('2026-12-01', 80),
    compared_with_test: tested('2026-12-01', 100),
  }
  expect(ratioDetail({ ...both, days_apart: 0 })).toBe('80 kg and 100 kg, tested on the same day.')
  expect(ratioDetail({ ...both, days_apart: 90 })).toContain('90 days apart.')
  expect(ratioDetail({ ...both, days_apart: 91 })).toContain('may have changed')
})
