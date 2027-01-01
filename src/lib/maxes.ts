import type { Accuracy, ComparedTest, LiftRatio, OneRepMaxTest } from '../api.ts'
import { plural, showDate } from './format.ts'

/**
 * How much tested 1RMs typically vary from one time to the next, in percent. It is the
 * median of 32 studies: https://pubmed.ncbi.nlm.nih.gov/32681399/
 */
export const TEST_VARIATION = 4.2

/** With fewer tests than this, one good or bad day decides the average. */
const MIN_TESTS_TO_JUDGE = 5

/** Tests further apart than this may compare two different levels of strength. */
const MAX_DAYS_APART = 90

const oneDecimal = (number: number) => Math.round(number * 10) / 10

/** How a lift changed from its first test to its latest. */
export function changeText(tests: OneRepMaxTest[]): string {
  if (tests.length < 2) return 'Test it again later to see a change.'
  const [first, last] = [tests[0], tests[tests.length - 1]]
  const since = `since ${showDate(first.performed_on)}`
  const change = oneDecimal(last.weight_kg - first.weight_kg)
  if (change === 0) return `The same as on ${showDate(first.performed_on)}.`
  const percent = oneDecimal((Math.abs(change) / first.weight_kg) * 100)
  const text = `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} kg (${percent}%) ${since}.`
  return percent <= TEST_VARIATION
    ? `${text} Tests vary by about that much, so it may not be a real change.`
    : text
}

/** What the app would have estimated before a test. */
export function comparisonText({ estimate, difference_percent: difference }: ComparedTest): string {
  if (!estimate || difference === null) return 'No usable top set in the 4 weeks before'
  const text = `Estimate: ${estimate.weight_kg} kg`
  if (difference === 0) return `${text}, the same`
  return `${text}, ${Math.abs(difference)}% too ${difference > 0 ? 'high' : 'low'}`
}

/** How good the estimates are, in sentences. */
export function accuracyTexts(accuracy: Accuracy | null): { title: string; detail: string } {
  if (!accuracy) {
    return {
      title: 'Nothing to compare yet',
      detail:
        'Test a lift that has a logged top set at RPE 7 or more in the 4 weeks before. The app then compares the two.',
    }
  }
  const { tests, average_error_percent: error, average_difference_percent: lean } = accuracy
  const direction =
    lean === 0
      ? 'Too high and too low cancel out.'
      : `They were ${Math.abs(lean)}% too ${lean > 0 ? 'high' : 'low'} when those above and below cancel out.`
  return {
    title: `${error}% off on average`,
    detail:
      tests < MIN_TESTS_TO_JUDGE
        ? `From ${plural(tests, 'test')}, which is too few to judge the estimates.`
        : `From ${tests} tests. ${direction}`,
  }
}

/** What a ratio is worked out from, or what is missing. */
export function ratioDetail(ratio: LiftRatio): string {
  const { lift, compared_with, lift_test, compared_with_test, days_apart } = ratio
  if (!lift_test || !compared_with_test || days_apart === null) {
    const missing = [!lift_test && lift, !compared_with_test && compared_with].filter(Boolean)
    return `Not tested yet: ${missing.join(' and ').toLowerCase()}.`
  }
  const text = `${lift_test.weight_kg} kg and ${compared_with_test.weight_kg} kg`
  return days_apart > MAX_DAYS_APART
    ? `${text}, tested ${days_apart} days apart. Your strength may have changed in between.`
    : `${text}, tested ${days_apart === 0 ? 'on the same day' : `${plural(days_apart, 'day')} apart`}.`
}
