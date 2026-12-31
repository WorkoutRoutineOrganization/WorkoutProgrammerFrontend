import type { Coverage, Muscle, SetCounts, WeeksCoverage } from '../api.ts'
import { POSITIONS } from './mobility.ts'

/** The muscle groups, from head to toe. */
export const MUSCLE_NAMES: Record<Muscle, string> = {
  front_delts: 'Front delts',
  side_delts: 'Side delts',
  rear_delts: 'Rear delts',
  chest: 'Chest',
  upper_back: 'Upper back and traps',
  lats: 'Lats',
  biceps: 'Biceps',
  triceps: 'Triceps',
  abs: 'Abs',
  lower_back: 'Lower back',
  glutes: 'Glutes',
  quads: 'Quads',
  hamstrings: 'Hamstrings',
  adductors: 'Adductors',
  calves: 'Calves',
}
/** Names that fit around a chart on a phone. */
export const SHORT_MUSCLE_NAMES: Record<Muscle, string> = {
  ...MUSCLE_NAMES,
  upper_back: 'Upper back',
}
export const MUSCLES = Object.keys(MUSCLE_NAMES) as Muscle[]

export type Quality = keyof SetCounts
export const QUALITY_NAMES = {
  max_strength: 'Max strength',
  max_power: 'Max power',
  hypertrophy: 'Hypertrophy',
  strength_endurance: 'Strength endurance',
  sets: 'All sets',
} satisfies Partial<Record<Quality, string>>
export type ShownQuality = keyof typeof QUALITY_NAMES
export const QUALITIES = Object.keys(QUALITY_NAMES) as ShownQuality[]

/** What the diagrams can show: the sets for a quality, or the minutes of mobility. */
export type Shown = ShownQuality | 'mobility'
export const shownName = (shown: Shown) =>
  shown === 'mobility' ? 'Mobility' : QUALITY_NAMES[shown]

/** The weekly sets or minutes for each muscle. */
export const muscleValues = ({ muscles, mobility }: Coverage, shown: Shown) =>
  shown === 'mobility'
    ? mobility.muscles
    : (Object.fromEntries(MUSCLES.map((muscle) => [muscle, muscles[muscle][shown]])) as Record<
        Muscle,
        number
      >)

/** How dark a number of weekly sets or minutes is shown, from 0 for none to 3. */
export const shade = (sets: number) => (sets === 0 ? 0 : sets < 5 ? 1 : sets < 10 ? 2 : 3)
export const SHADE_NAMES = ['None', 'Under 5', '5 to under 10', '10 or more']

/** The sets between two rings of a chart with this many rings, so that `highest` fits. */
export const ringStep = (highest: number, rings: number) =>
  [0.5, 1, 2, 2.5, 5, 10, 15, 20, 25, 50].find((step) => step * rings >= highest) ??
  Math.ceil(highest / rings)

/** A number of sets with at most one decimal. */
export const setsNumber = (sets: number) => `${Math.round(sets * 10) / 10}`

/** The numbers of the weeks, counted from 1, that have any sets or mobility. */
export const weeksWithWork = ({ weeks }: WeeksCoverage) =>
  weeks.flatMap(({ total, mobility }, index) =>
    total.sets > 0 || POSITIONS.some((position) => mobility.positions[position] > 0)
      ? [index + 1]
      : [],
  )

const averageCounts = (counts: SetCounts[]): SetCounts => {
  const average = (quality: Quality) =>
    counts.reduce((sum, count) => sum + count[quality], 0) / counts.length
  return {
    sets: average('sets'),
    max_strength: average('max_strength'),
    max_power: average('max_power'),
    hypertrophy: average('hypertrophy'),
    strength_endurance: average('strength_endurance'),
    other: average('other'),
  }
}

const averageOf = <K extends string>(keys: K[], values: Record<K, number>[]) =>
  Object.fromEntries(
    keys.map((key) => [key, values.reduce((sum, value) => sum + value[key], 0) / values.length]),
  ) as Record<K, number>

/** The average of the weeks with these numbers, of which there must be at least one. */
export function averageWeek({ weeks }: WeeksCoverage, numbers: number[]): Coverage {
  const chosen = numbers.map((number) => weeks[number - 1])
  return {
    total: averageCounts(chosen.map((week) => week.total)),
    muscles: Object.fromEntries(
      MUSCLES.map((muscle) => [muscle, averageCounts(chosen.map((week) => week.muscles[muscle]))]),
    ) as Record<Muscle, SetCounts>,
    mobility: {
      positions: averageOf(POSITIONS, chosen.map((week) => week.mobility.positions)),
      muscles: averageOf(MUSCLES, chosen.map((week) => week.mobility.muscles)),
    },
  }
}

export const untrained = (coverage: Coverage) =>
  MUSCLES.filter((muscle) => coverage.muscles[muscle].sets === 0)
