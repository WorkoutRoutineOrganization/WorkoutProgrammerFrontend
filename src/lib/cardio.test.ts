import { expect, test } from 'vitest'
import type { CardioLog } from '../api.ts'
import {
  ACTIVITIES,
  cardioDetail,
  cardioText,
  countedMinutes,
  knownActivities,
  lastWeeks,
  weekStart,
} from './cardio.ts'

const log = (changes: Partial<CardioLog>): CardioLog => ({
  id: 1,
  performed_on: '2026-12-30',
  activity: 'Rowing',
  minutes: 30,
  effort: 'easy',
  distance_km: null,
  average_heart_rate: null,
  ...changes,
})

test('weeks start on Monday', () => {
  expect(weekStart('2026-12-28')).toBe('2026-12-28')
  expect(weekStart('2027-01-03')).toBe('2026-12-28')
  expect(weekStart('2027-01-04')).toBe('2027-01-04')
})

test('minutes are added up for each week, also empty ones', () => {
  const logs = [
    log({}),
    log({ performed_on: '2026-12-28', minutes: 20, effort: 'hard' }),
    log({ performed_on: '2026-12-28', minutes: 10 }),
    log({ performed_on: '2026-12-20', minutes: 45 }),
    log({ performed_on: '2026-12-13', minutes: 99 }),
  ]
  expect(lastWeeks(logs, '2026-12-30', 3)).toEqual([
    { start: '2026-12-14', easy: 45, hard: 0 },
    { start: '2026-12-21', easy: 0, hard: 0 },
    { start: '2026-12-28', easy: 40, hard: 20 },
  ])
})

test('a hard minute counts as two easy ones', () => {
  expect(countedMinutes({ start: '2026-12-28', easy: 40, hard: 20 })).toBe(80)
})

test('other activities are suggested once they are logged', () => {
  const logs = [log({ activity: 'Hiking' }), log({ activity: 'hiking' }), log({ activity: 'rowing' })]
  expect(knownActivities(logs)).toEqual([...ACTIVITIES, 'Hiking'])
})

test('a session is described with what was given', () => {
  expect(cardioText(log({}))).toBe('Rowing, 30 min easy')
  expect(cardioDetail(log({}))).toBe('')
  expect(cardioDetail(log({ distance_km: 6.5, average_heart_rate: 135 }))).toBe(
    '6.5 km, heart rate 135',
  )
})
