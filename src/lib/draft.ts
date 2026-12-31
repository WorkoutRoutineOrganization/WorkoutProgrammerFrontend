import type {
  Day,
  Intensity,
  Method,
  MobilityPlan,
  ProgramSettings,
  TopSetChoice,
  WeekSettings,
} from '../api.ts'
import { DAYS } from '../api.ts'
import { MAX_HEAVY_REPS } from './format.ts'
import { onTrainingDays } from './mobility.ts'

/** An exercise in the form for a new program. */
export interface ExerciseDraft {
  /** Tells exercises apart while they are edited. */
  key: string
  name: string
  days: Day[]
  reps?: number
  /** Days that aren't selected can have one too, for when they are selected again. */
  topSets: Partial<Record<Day, TopSetChoice>>
  /** Days with strength endurance, which are used instead of their top set. As above. */
  enduranceDays?: Day[]
}

export interface Draft {
  method: Method
  /** Emerging strategies uses only the first. */
  weeks: WeekSettings[]
  exercises: ExerciseDraft[]
  /** Its days can include some without exercises, for when they get one again. */
  mobility: MobilityPlan[]
}

export const newExercise = (): ExerciseDraft => ({
  key: Math.random().toString(36).slice(2),
  name: '',
  days: [],
  topSets: {},
})

export const newDraft = (): Draft => ({
  method: 'planned_weeks',
  weeks: [{ intensity: 'moderate', volume: 'medium' }],
  exercises: [newExercise()],
  mobility: [],
})

/** The intensities with top sets, which emerging strategies follows. */
export const FOLLOWED_INTENSITIES: Intensity[] = [
  'moderate',
  'moderate_plus',
  'heavy',
  'heavy_plus',
]

/**
 * Changes how weeks are decided. The other weeks stay in the draft, for when it is
 * changed back.
 */
export function withMethod(draft: Draft, method: Method): Draft {
  const [week] = draft.weeks
  if (method === 'planned_weeks' || FOLLOWED_INTENSITIES.includes(week.intensity)) {
    return { ...draft, method }
  }
  return { ...draft, method, weeks: draft.weeks.with(0, { ...week, intensity: 'moderate' }) }
}

/** The settings to send. */
export const toSettings = (draft: Draft): ProgramSettings => ({
  ...(draft.method === 'emerging_strategies'
    ? { method: draft.method, weeks: draft.weeks.slice(0, 1) }
    : { weeks: draft.weeks }),
  exercises: draft.exercises.map(({ name, days, reps, topSets, enduranceDays = [] }) => {
    const endurance = days.filter((day) => enduranceDays.includes(day))
    return {
      name,
      days,
      reps,
      top_sets: Object.fromEntries(
        days.flatMap((day) =>
          topSets[day] && !endurance.includes(day) ? [[day, topSets[day]]] : [],
        ),
      ),
      ...(endurance.length > 0 && { endurance_days: endurance }),
    }
  }),
  ...(draft.mobility.length > 0 && {
    mobility: onTrainingDays(draft.mobility, draft.exercises),
  }),
})

export const hasEndurance = ({ enduranceDays = [] }: ExerciseDraft, day: Day) =>
  enduranceDays.includes(day)

/** Changes a day to or from strength endurance. */
export const withEndurance = (exercise: ExerciseDraft, day: Day, isOn: boolean): ExerciseDraft => ({
  ...exercise,
  enduranceDays: DAYS.filter((other) => (other === day ? isOn : hasEndurance(exercise, other))),
})

/**
 * Selects or clears a day. A new day without a choice of sets starts with that of the
 * closest selected day before it, or else after it.
 */
export function toggleDay(exercise: ExerciseDraft, day: Day): ExerciseDraft {
  if (exercise.days.includes(day)) {
    return { ...exercise, days: exercise.days.filter((other) => other !== day) }
  }
  const index = DAYS.indexOf(day)
  const closest = [...DAYS.slice(0, index).reverse(), ...DAYS.slice(index + 1)].find((other) =>
    exercise.days.includes(other),
  )
  const topSet = exercise.topSets[day] ?? (closest && exercise.topSets[closest])
  const isEndurance =
    hasEndurance(exercise, day) ||
    (!exercise.topSets[day] && closest !== undefined && hasEndurance(exercise, closest))
  return {
    ...withEndurance(exercise, day, isEndurance),
    days: DAYS.filter((other) => other === day || exercise.days.includes(other)),
    topSets: { ...exercise.topSets, [day]: topSet },
  }
}

/** Changes the reps of a top set, dropping what a volume top set can't have. */
export const withTopSetReps = (topSet: TopSetChoice, reps?: number): TopSetChoice =>
  reps !== undefined && reps > MAX_HEAVY_REPS
    ? { reps, backoff_sets: topSet.backoff_sets }
    : { ...topSet, reps }

/** Settings saved by an older version, where top sets were chosen in other places. */
interface OldSettings {
  weeks: (WeekSettings & { top_set_reps?: number })[]
  exercises: (ProgramSettings['exercises'][number] & {
    top_set?: boolean
    top_set_reps?: number
  })[]
}

/**
 * Starts a new program from a saved one's settings. `notes` says what couldn't be
 * kept.
 */
export function copySettings(settings: ProgramSettings): { draft: Draft; notes: string[] } {
  const old: OldSettings = settings
  const notes: string[] = []

  if (old.weeks.some((week) => week.intensity === 'max')) {
    notes.push("Max weeks aren't planned by hand, so they are now Heavy+.")
  }
  const weeks = old.weeks.map(({ intensity, volume }): WeekSettings => ({
    intensity: intensity === 'max' ? 'heavy_plus' : intensity,
    volume,
  }))

  // The oldest programs chose the top set reps for each week. They can only be kept
  // when every week has the same.
  const weekReps = new Set(old.weeks.map((week) => week.top_set_reps))
  if (weekReps.size > 1 && old.exercises.some((exercise) => exercise.top_set)) {
    notes.push('The saved program has other top sets in each week. They are now set to auto.')
  }
  const everyWeekReps = weekReps.size === 1 ? [...weekReps][0] : undefined

  const exercises = old.exercises.map((exercise): ExerciseDraft => {
    const oldTopSet: TopSetChoice | undefined = exercise.top_set
      ? { reps: exercise.top_set_reps ?? everyWeekReps }
      : undefined
    return {
      ...newExercise(),
      name: exercise.name,
      days: exercise.days,
      reps: exercise.reps,
      topSets: oldTopSet
        ? Object.fromEntries(exercise.days.map((day) => [day, oldTopSet]))
        : (exercise.top_sets ?? {}),
      enduranceDays: exercise.endurance_days,
    }
  })
  const { method = 'planned_weeks', mobility = [] } = settings
  return { draft: { method, weeks, exercises, mobility }, notes }
}
