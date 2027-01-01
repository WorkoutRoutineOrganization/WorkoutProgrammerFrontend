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

/** A joint moving in one direction, which mobility drills work on. */
export type Position =
  | 'ankles'
  | 'deep_squat'
  | 'hips_apart'
  | 'hips_front'
  | 'hamstrings'
  | 'overhead'
/** How far a mobility drill is on the way from easy to hard. */
export type Step = 'assisted' | 'bodyweight' | 'loaded'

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

export interface MobilityPlan {
  position: Position
  step: Step
  /** Only days that have exercises. */
  days: Day[]
}

export interface ProgramSettings {
  /** Without it, all weeks are planned in advance. */
  method?: Method
  /** For emerging strategies, only the week to repeat. */
  weeks: WeekSettings[]
  exercises: ExercisePlan[]
  mobility?: MobilityPlan[]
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

/** A mobility drill, to do after the exercises. */
export interface Drill {
  position: Position
  step: Step
  name: string
  cue: string
  sets: number
  /** The slow reps in each set, or `null` for a hold. */
  reps: number | null
  /** For one side, if it is done for each. */
  seconds_per_set: number
  per_side: boolean
}

export interface PositionDrills {
  position: Position
  muscles: Muscle[]
  drills: Drill[]
}

export interface Workout {
  day: Day
  exercises: PlannedExercise[]
  mobility?: Drill[]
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
  mobility: MobilityMinutes
}

/** Minutes of mobility drills. Only one side counts. */
export interface MobilityMinutes {
  positions: Record<Position, number>
  /** For the muscles that the positions stretch. */
  muscles: Record<Muscle, number>
}

export interface WeeksCoverage {
  weeks: Coverage[]
  /** Exercises that have no muscles in the exercise list. */
  not_counted: string[]
  /** How heavy each lift is, for each week. */
  heaviness: LiftHeaviness[][]
}

/** How heavy a lift is in one week. Only sets with a percentage of the 1RM are included. */
export interface LiftHeaviness {
  exercise: string
  reps: number
  /** `null` without any reps. */
  average_percent: number | null
  reps_at_80: number
  /** These are also in `reps_at_80`. */
  reps_at_90: number
  /** The reps divided by 100 minus the percentage, added up over the sets. */
  inol: number
  /** Only the workouts with some INOL. */
  workouts: { day: Day; inol: number }[]
  /** Sets that aren't included, because the plan has no percentage for them. */
  sets_without_percent: number
  /** Logged sets that aren't included, because the lift has no 1RM. */
  sets_without_one_rep_max: number
}

/** How the logs of a lift compare with the plan in one week. */
export interface LiftAdherence {
  exercise: string
  planned_sets: number
  /** Never more than planned. */
  sets_done: number
  extra_sets: number
  /** They may have been skipped or not written down. */
  sets_not_logged: number
  /** The logged RPE minus the target, on average, or `null` without any. */
  rpe_difference: number | null
  rpe_count: number
}

export interface Adherence {
  /** The last one with a log, or `null` if nothing is logged. */
  last_workout: { week: number; day: Day } | null
  /** Up to the last workout. Later ones aren't due yet. */
  weeks: LiftAdherence[][]
  off_target: OffTarget[]
}

/** A lift whose latest logged RPEs were all too high or all too low. */
export interface OffTarget {
  exercise: string
  rpe_difference: number
  /** How many workouts that is the average of. */
  workouts: number
  /** How the top sets compared with the plan, or `null` if that isn't known. */
  work: 'less' | 'as_planned' | 'more' | null
  /** Speed and technique limit the lift, so it shouldn't be taken to failure. */
  is_fast: boolean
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

interface MobilityPlace {
  week: number
  day: Day
  position: Position
}

export interface NewMobilityLog extends MobilityPlace {
  performed_on: string
  sets_done: number
  /** Only for loaded drills, which need it. */
  weight_kg?: number
}

export interface MobilityLog extends MobilityPlace {
  id: number
  program_id: number | null
  program_name: string | null
  performed_on: string
  step: Step
  name: string
  planned_sets: number
  seconds_per_set: number
  sets_done: number
  weight_kg: number | null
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

/** What was done of one lift or of all of them, compared with the plan. */
export interface ReportedWork extends Omit<LiftAdherence, 'exercise'> {
  /**
   * Sets times reps times weight, in percent of the planned amount. `null` without a 1RM,
   * or when the plan has no percentages.
   */
  volume_percent: number | null
  weights_compared: number
  /** How many of them were clearly lighter than planned. */
  lighter: number
  /** How many RPEs were at least 1 above the target, and at least 1 below it. */
  harder: number
  easier: number
}

export interface LiftReport extends ReportedWork {
  exercise: string
  /** The 1RM was entered or changed after the block began. */
  is_one_rep_max_newer: boolean
  /** `null` without a top set that gives an estimate. */
  strength: {
    weeks: { week: number; estimated_one_rep_max_kg: number }[]
    /** The averages of the first and last two weeks. `null` with fewer than four. */
    first_kg: number | null
    last_kg: number | null
    change_percent: number | null
    outcome: 'up' | 'unclear' | 'down' | null
    /** The reps of the top sets changed too, which makes the estimates hard to compare. */
    is_other_reps: boolean
  } | null
}

/** How a block went. A program with planned weeks is one block. */
export interface BlockReport extends ReportedWork {
  number: number
  first_week: number
  last_week: number
  /** If not, only workouts up to the last logged one count. */
  is_finished: boolean
  workouts: number
  missed_workouts: { week: number; day: Day }[]
  /** Enough was done to judge the plan by its result. */
  is_followed: boolean
  effort: 'unknown' | 'easier' | 'as_planned' | 'harder'
  result: 'unknown' | 'up' | 'unclear' | 'mixed' | 'down'
  lifts: LiftReport[]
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

export const getAdherence = (id: string) =>
  request<Adherence>('GET', `/api/programs/${id}/adherence`)

/** The blocks of a program that have logs, oldest first. */
export const getReport = (id: string) =>
  request<{ blocks: BlockReport[] }>('GET', `/api/programs/${id}/report`)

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
  mobility: MobilityLog[]
}

export async function getProgramWithLogs(id: string): Promise<ProgramWithLogs> {
  const [saved, topSets, regularSets, mobility] = await Promise.all([
    getProgram(id),
    request<TopSetLog[]>('GET', `/api/programs/${id}/top-sets`),
    request<RegularSetLog[]>('GET', `/api/programs/${id}/regular-sets`),
    request<MobilityLog[]>('GET', `/api/programs/${id}/mobility`),
  ])
  return { saved, topSets, regularSets, mobility }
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

/** Every position with its mobility drills. */
export const listPositionDrills = () => request<PositionDrills[]>('GET', '/api/mobility/drills')

export const logMobility = (programId: number, log: NewMobilityLog) =>
  request<MobilityLog>('PUT', `/api/programs/${programId}/mobility`, log)

/** A position's logged drills from every program, newest first. */
export const listMobility = (position: Position) =>
  request<MobilityLog[]>('GET', `/api/mobility${query('position', position)}`)

export const deleteMobility = (id: number) => request<void>('DELETE', `/api/mobility/${id}`)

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
