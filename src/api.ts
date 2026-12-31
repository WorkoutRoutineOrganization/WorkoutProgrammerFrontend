// The API's types and requests. The API is documented in the README of the
// WorkoutProgrammer repository.

export const DAYS = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
] as const
export type Day = (typeof DAYS)[number]

export type Intensity =
  | 'light'
  | 'light_plus'
  | 'moderate'
  | 'moderate_plus'
  | 'heavy'
  | 'heavy_plus'
  | 'max'
export type Volume = 'low' | 'medium' | 'high'
export type Goal = 'competition' | 'max_power' | 'general_strength' | 'bodybuilding'

export interface RepRange {
  min: number
  max: number
}

export type Muscle =
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'chest'
  | 'upper_back'
  | 'lats'
  | 'biceps'
  | 'triceps'
  | 'abs'
  | 'lower_back'
  | 'glutes'
  | 'quads'
  | 'hamstrings'
  | 'adductors'
  | 'calves'

export interface Muscles {
  direct_muscles: Muscle[]
  /** Those that only assist. */
  indirect_muscles: Muscle[]
}

export interface Exercise extends Muscles {
  name: string
  goal: Goal
  rep_range: RepRange
}

export interface WeekSettings {
  intensity: Intensity
  volume: Volume
}

/** What is left out is chosen by each week's settings. */
export interface TopSetChoice {
  reps?: number
  backoff_sets?: number
  backoff_reps?: number
  backoff_drop_percent?: number
}

export interface ExercisePlan {
  name: string
  days: Day[]
  reps?: number
  top_sets?: Partial<Record<Day, TopSetChoice>>
  /** The days with long sets for strength endurance, which can't have a top set. */
  endurance_days?: Day[]
}

/** How the weeks of a program are decided: all in advance, or by how it goes. */
export type Method = 'planned_weeks' | 'emerging_strategies'

export interface ProgramSettings {
  /** Without it, all weeks are planned in advance. */
  method?: Method
  /** For emerging strategies, only the week to repeat. */
  weeks: WeekSettings[]
  exercises: ExercisePlan[]
}

export interface TopSet {
  reps: number
  rpe: number
  percent_of_one_rep_max: number
  backoff_drop_percent: number | null
}

/**
 * Programs are kept as they were when they were saved, so the ones from older
 * versions lack the optional fields.
 */
export interface PlannedExercise {
  name: string
  rep_range?: RepRange | null
  top_set?: TopSet | null
  sets: number
  reps: number | null
  flexible_reps?: RepRange | null
  is_endurance?: boolean
  percent_of_one_rep_max: number | null
}

export interface Workout {
  day: Day
  exercises: PlannedExercise[]
}

/** Where a week is in a program that follows emerging strategies. */
export interface BlockWeek {
  /** Counted from 1. */
  number: number
  phase: 'development' | 'easier'
}

export interface Week extends WeekSettings {
  block?: BlockWeek
  workouts: Workout[]
}

export interface Program {
  weeks: Week[]
}

export interface ProgramSummary {
  id: number
  name: string
  created_at: string
}

export interface SavedProgram extends ProgramSummary {
  settings: ProgramSettings
  program: Program
}

/** Numbers of sets. One set can train several qualities. */
export interface SetCounts {
  sets: number
  max_strength: number
  max_power: number
  hypertrophy: number
  strength_endurance: number
  other: number
}

/** What one week trains. */
export interface Coverage {
  total: SetCounts
  /** Sets count as half for muscles that only assist. */
  muscles: Record<Muscle, SetCounts>
}

export interface WeeksCoverage {
  weeks: Coverage[]
  /** Exercises that have no muscles in the exercise list. */
  not_counted: string[]
}

export interface ProgramCoverage {
  planned: WeeksCoverage
  /** Only the logged sets. */
  done: WeeksCoverage
}

/** Where a set is in a program. `week` counts from 1. */
export interface PlannedPlace {
  week: number
  day: Day
  exercise: string
}

interface Log extends PlannedPlace {
  id: number
  program_id: number | null
  program_name: string | null
  performed_on: string
  weight_kg: number
  reps: number
}

export interface TopSetLog extends Log {
  rpe: number
  /** `null` if the set was too easy or too long to tell. */
  estimated_one_rep_max_kg: number | null
  dropset_reps: number
  planned_dropsets: number | null
  /** `null` until it is logged, which isn't the same as doing none. */
  dropsets_done: number | null
  planned_backoff_sets: number | null
  backoff_sets_done: number | null
}

export interface RegularSetLog extends Log {
  planned_sets: number
  sets_done: number
  last_set_reps: number | null
  last_set_rpe: number | null
}

export interface NewTopSetLog extends PlannedPlace {
  performed_on: string
  weight_kg: number
  reps: number
  rpe: number
}

export interface NewRegularSetLog extends PlannedPlace {
  performed_on: string
  weight_kg: number
  sets_done: number
  reps: number
  last_set_reps?: number
  last_set_rpe?: number
}

/** The most a user can lift once in an exercise, as they entered it. */
export interface OneRepMax {
  exercise: string
  weight_kg: number
  updated_at: string
}

/** A 1RM worked out from an exercise's latest logged top sets. */
export interface EstimatedOneRepMax {
  exercise: string
  weight_kg: number
  /** How many logged sets it is the average of. */
  sets: number
  /** The date of the newest of them. */
  performed_on: string
}

export type LiftState = 'too_early' | 'progressing' | 'stalled'

export interface LiftWeek {
  week: number
  block: number
  estimated_one_rep_max_kg: number
}

export interface LiftProgress {
  exercise: string
  /** In the last block, or `null` if the lift has no top sets in it. */
  state: LiftState | null
  weeks: LiftWeek[]
}

/** How a program that follows emerging strategies is going. */
export interface Progress {
  block: BlockWeek
  block_weeks: number
  easier_weeks: number
  suggested_easier_weeks: number
  suggestion: 'finish_week' | 'repeat' | 'easier_week' | 'new_block'
  lifts: LiftProgress[]
}

/** The choices that apply everywhere in the app. */
export interface Settings {
  weight_increment_kg: number
}

/** Whether the user could still talk during cardio. */
export type Effort = 'easy' | 'hard'

export interface NewCardioLog {
  performed_on: string
  activity: string
  minutes: number
  effort: Effort
  distance_km?: number
  average_heart_rate?: number
}

export interface CardioLog {
  id: number
  performed_on: string
  activity: string
  minutes: number
  effort: Effort
  distance_km: number | null
  average_heart_rate: number | null
}

const SERVER_LOST = "Couldn't reach the server. Check that it is running."

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error(SERVER_LOST)
  }
  if (response.status === 204) return undefined as T
  let data
  try {
    data = await response.json()
  } catch {
    // The API always answers in JSON. The server in front of it doesn't when the
    // API is down.
    throw new Error(SERVER_LOST)
  }
  if (!response.ok) throw new Error(data.error ?? 'Something went wrong on the server.')
  return data
}

const query = (name: string, value: string) => `?${new URLSearchParams({ [name]: value })}`

export const searchExercises = (text: string) =>
  request<Exercise[]>('GET', `/api/exercises${query('search', text)}`)

export const addExercise = (exercise: {
  name: string
  goal: Goal
  min_reps?: number
  max_reps?: number
} & Muscles) => request<Exercise>('POST', '/api/exercises', exercise)

/** Replaces the muscles of an exercise in the list. */
export const setMuscles = (name: string, { direct_muscles, indirect_muscles }: Muscles) =>
  request<Exercise>('PATCH', '/api/exercises', { name, direct_muscles, indirect_muscles })

export const createProgram = (settings: ProgramSettings) =>
  request<Program>('POST', '/api/program', settings)

/** What a program would train, without saving it. */
export const coverProgram = (settings: ProgramSettings) =>
  request<WeeksCoverage>('POST', '/api/program/coverage', settings)

export const getProgramCoverage = (id: string) =>
  request<ProgramCoverage>('GET', `/api/programs/${id}/coverage`)

export const listPrograms = () => request<ProgramSummary[]>('GET', '/api/programs')

export const getProgram = (id: string) => request<SavedProgram>('GET', `/api/programs/${id}`)

export const saveProgram = (name: string, settings: ProgramSettings) =>
  request<SavedProgram>('POST', '/api/programs', { name, settings })

export const renameProgram = (id: number, name: string) =>
  request<ProgramSummary>('PATCH', `/api/programs/${id}`, { name })

export const deleteProgram = (id: number) => request<void>('DELETE', `/api/programs/${id}`)

export const getProgress = (id: number) =>
  request<Progress>('GET', `/api/programs/${id}/progress`)

export type NextWeek =
  | { next: 'repeat' | 'easier_week' }
  | { next: 'new_block'; settings: ProgramSettings }

/** Adds a week to a program that has `after_week` weeks now. */
export const addWeek = (id: number, after_week: number, next: NextWeek) =>
  request<SavedProgram>('POST', `/api/programs/${id}/weeks`, { after_week, ...next })

/** Removes the last week, which can't have logs. */
export const removeWeek = (id: number, week: number) =>
  request<SavedProgram>('DELETE', `/api/programs/${id}/weeks/${week}`)

export interface ProgramWithLogs {
  saved: SavedProgram
  topSets: TopSetLog[]
  regularSets: RegularSetLog[]
}

export async function getProgramWithLogs(id: string): Promise<ProgramWithLogs> {
  const [saved, topSets, regularSets] = await Promise.all([
    getProgram(id),
    request<TopSetLog[]>('GET', `/api/programs/${id}/top-sets`),
    request<RegularSetLog[]>('GET', `/api/programs/${id}/regular-sets`),
  ])
  return { saved, topSets, regularSets }
}

export const logTopSet = (programId: number, log: NewTopSetLog) =>
  request<TopSetLog>('PUT', `/api/programs/${programId}/top-sets`, log)

/** Logs how many dropsets or backoff sets were done after a top set. */
export const logSetsDone = (
  id: number,
  done: { dropsets_done: number } | { backoff_sets_done: number },
) => request<TopSetLog>('PATCH', `/api/top-sets/${id}`, done)

export const logRegularSets = (programId: number, log: NewRegularSetLog) =>
  request<RegularSetLog>('PUT', `/api/programs/${programId}/regular-sets`, log)

export const listTopSets = (exercise: string) =>
  request<TopSetLog[]>('GET', `/api/top-sets${query('exercise', exercise)}`)

export const listRegularSets = (exercise: string) =>
  request<RegularSetLog[]>('GET', `/api/regular-sets${query('exercise', exercise)}`)

/** The names of the exercises that have logged top sets. */
export const listTopSetExercises = () => request<string[]>('GET', '/api/top-sets/exercises')

export const deleteTopSet = (id: number) => request<void>('DELETE', `/api/top-sets/${id}`)

export const getSettings = () => request<Settings>('GET', '/api/settings')

export const changeSettings = (settings: Settings) =>
  request<Settings>('PATCH', '/api/settings', settings)

export const listOneRepMaxes = () => request<OneRepMax[]>('GET', '/api/one-rep-maxes')

export const listEstimatedMaxes = () =>
  request<EstimatedOneRepMax[]>('GET', '/api/one-rep-maxes/estimates')

export const setOneRepMax = (exercise: string, weight_kg: number) =>
  request<OneRepMax>('PUT', '/api/one-rep-maxes', { exercise, weight_kg })

export const deleteOneRepMax = (exercise: string) =>
  request<void>('DELETE', `/api/one-rep-maxes${query('exercise', exercise)}`)

export const deleteRegularSets = (id: number) =>
  request<void>('DELETE', `/api/regular-sets/${id}`)

/** All cardio sessions, newest first. */
export const listCardio = () => request<CardioLog[]>('GET', '/api/cardio')

export const logCardio = (log: NewCardioLog) => request<CardioLog>('POST', '/api/cardio', log)

export const deleteCardio = (id: number) => request<void>('DELETE', `/api/cardio/${id}`)
