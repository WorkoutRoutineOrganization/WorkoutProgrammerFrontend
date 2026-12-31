import type { Day, Drill, ExercisePlan, MobilityPlan, Position, Step, WeeksCoverage } from '../api.ts'
import { DAYS } from '../api.ts'

export const POSITION_NAMES: Record<Position, string> = {
  ankles: 'Ankles',
  deep_squat: 'Deep squat',
  hips_apart: 'Hips apart',
  hips_front: 'Front of hips',
  hamstrings: 'Hamstrings',
  overhead: 'Overhead',
}
export const POSITIONS = Object.keys(POSITION_NAMES) as Position[]

export const STEP_NAMES: Record<Step, string> = {
  assisted: 'Assisted',
  bodyweight: 'Bodyweight',
  loaded: 'Loaded',
}

type Dose = Pick<Drill, 'reps' | 'seconds_per_set' | 'per_side'>

/** How much to do, such as `2 × 60 s per side`. */
export const doseText = (sets: number, { reps, seconds_per_set, per_side }: Dose) =>
  `${sets} × ${reps === null ? `${seconds_per_set} s` : `${reps} slow reps`}${per_side ? ' per side' : ''}`

/** How long drills take in whole minutes, without the time between them. */
export const drillMinutes = (drills: Drill[]) =>
  Math.ceil(
    drills.reduce(
      (sum, { sets, seconds_per_set, per_side }) => sum + sets * seconds_per_set * (per_side ? 2 : 1),
      0,
    ) / 60,
  )

/** The days with any exercise, Monday first. */
export const trainingDays = (exercises: Pick<ExercisePlan, 'days'>[]): Day[] =>
  DAYS.filter((day) => exercises.some((exercise) => exercise.days.includes(day)))

/** Leaves out days without exercises, which the API refuses. */
export function onTrainingDays(
  mobility: MobilityPlan[],
  exercises: Pick<ExercisePlan, 'days'>[],
): MobilityPlan[] {
  const days = trainingDays(exercises)
  return mobility.map((plan) => ({ ...plan, days: days.filter((day) => plan.days.includes(day)) }))
}

/** Whether any week has minutes of mobility. */
export const hasMobility = ({ weeks }: WeeksCoverage) =>
  weeks.some((week) => POSITIONS.some((position) => week.mobility.positions[position] > 0))
