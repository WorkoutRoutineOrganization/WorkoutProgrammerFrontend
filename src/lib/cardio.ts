import type { CardioLog, Effort } from '../api.ts'

/** The activities to choose from. Users can also type others. */
export const ACTIVITIES = ['Running', 'Cycling', 'Rowing', 'Walking', 'Swimming', 'Elliptical']

export const EFFORT_NAMES: Record<Effort, string> = { easy: 'Easy', hard: 'Hard' }

/**
 * The least easy minutes a week that the World Health Organization recommends to
 * adults, and the amount up to which it expects clear extra benefits.
 */
export const RECOMMENDED_MINUTES = { min: 150, max: 300 }

/** The easy minutes that a hard one counts for, from the same advice. */
const HARD_MINUTE = 2

export interface CardioWeek {
  /** The Monday it starts on, such as `2026-12-28`. */
  start: string
  easy: number
  hard: number
}

/** The minutes of a week, with hard ones counted double. */
export const countedMinutes = ({ easy, hard }: CardioWeek) => easy + hard * HARD_MINUTE

const DAY = 24 * 60 * 60 * 1000

/** Moves a date without a time. JavaScript reads those as UTC, where every day is as long. */
const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

/** The Monday of a date's week. */
export const weekStart = (date: string) => addDays(date, -((new Date(date).getUTCDay() + 6) % 7))

/** The last `count` weeks up to the one with `today`, oldest first, also those without cardio. */
export function lastWeeks(logs: CardioLog[], today: string, count: number): CardioWeek[] {
  const thisWeek = weekStart(today)
  return Array.from({ length: count }, (_, index) => {
    const start = addDays(thisWeek, (index + 1 - count) * 7)
    const inWeek = logs.filter((log) => weekStart(log.performed_on) === start)
    const minutes = (effort: Effort) =>
      inWeek.reduce((sum, log) => sum + (log.effort === effort ? log.minutes : 0), 0)
    return { start, easy: minutes('easy'), hard: minutes('hard') }
  })
}

/** The usual activities, and then others that were logged. */
export function knownActivities(logs: CardioLog[]): string[] {
  const names = new Map<string, string>()
  for (const name of [...ACTIVITIES, ...logs.map((log) => log.activity)]) {
    const lookup = name.toLowerCase()
    if (!names.has(lookup)) names.set(lookup, name)
  }
  return [...names.values()]
}

/** What was done, such as `Rowing, 30 min easy`. */
export const cardioText = (log: CardioLog) =>
  `${log.activity}, ${log.minutes} min ${log.effort}`

/** The optional parts of a log, such as `6.5 km, heart rate 135`. */
export const cardioDetail = (log: CardioLog) =>
  [
    log.distance_km !== null && `${log.distance_km} km`,
    log.average_heart_rate !== null && `heart rate ${log.average_heart_rate}`,
  ]
    .filter(Boolean)
    .join(', ')
