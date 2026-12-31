import type { ReactNode } from 'react'
import type { OneRepMax, Program, Workout } from '../api.ts'
import { blockText } from '../lib/emerging.ts'
import { capitalize } from '../lib/format.ts'
import { doseText } from '../lib/mobility.ts'
import { findMax } from '../lib/oneRepMax.ts'
import { IntensityLabel, Plates } from './IntensityLabel.tsx'
import { PlannedSets } from './PlannedSets.tsx'

interface Props {
  program: Program
  /** The week to show, counted from 1. */
  week: number
  onWeek: (week: number) => void
  /** The 1RMs that were entered, to show weights in kg. */
  maxes?: OneRepMax[]
  /** Something to show with each workout, such as a link to log it. */
  workoutAction?: (week: number, workout: Workout) => ReactNode
}

/** One week of a program at a time, with buttons for the others. */
export function ProgramWeeks({ program, week, onWeek, maxes, workoutAction }: Props) {
  const shown = program.weeks[week - 1]
  return (
    <section aria-label="Weeks">
      <div className="week-tabs" role="group" aria-label="Choose a week">
        {program.weeks.map(({ intensity, block }, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={index + 1 === week}
            onClick={() => onWeek(index + 1)}
          >
            Week {index + 1}
            {block?.phase === 'easier' && ' easier'}
            <Plates intensity={intensity} />
          </button>
        ))}
      </div>
      <h2>
        Week {week} <IntensityLabel {...shown} />
      </h2>
      {shown.block && <p className="muted block">{blockText(shown.block)}</p>}
      <div className="workouts">
        {shown.workouts.map((workout) => (
          <article key={workout.day} className="card">
            <header>
              <h3>{capitalize(workout.day)}</h3>
              {workoutAction?.(week, workout)}
            </header>
            {workout.exercises.map((exercise) => (
              <div key={exercise.name}>
                <h4>{exercise.name}</h4>
                <PlannedSets exercise={exercise} oneRepMax={findMax(maxes, exercise.name)} />
              </div>
            ))}
            {workout.mobility && (
              <div>
                <h4>Mobility</h4>
                <ul className="planned-drills">
                  {workout.mobility.map((drill) => (
                    <li key={drill.position}>
                      {drill.name}, {doseText(drill.sets, drill)}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}
