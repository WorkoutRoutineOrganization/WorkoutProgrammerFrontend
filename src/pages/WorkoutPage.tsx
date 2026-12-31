import { useState } from 'react'
import { Link, useParams } from 'react-router'
import type { Day, OneRepMax, ProgramWithLogs, Workout } from '../api.ts'
import { getProgramWithLogs } from '../api.ts'
import { IntensityLabel } from '../components/IntensityLabel.tsx'
import { MobilityCard } from '../components/MobilityCard.tsx'
import { OneRepMaxes } from '../components/OneRepMaxes.tsx'
import { PlannedSets } from '../components/PlannedSets.tsx'
import { RegularSetsCard } from '../components/RegularSetsCard.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import { TopSetCard } from '../components/TopSetCard.tsx'
import { capitalize, today } from '../lib/format.ts'
import { findMax, liftsWithPercents } from '../lib/oneRepMax.ts'
import { countLogged, findLog } from '../lib/progress.ts'
import { useLoad } from '../lib/useLoad.ts'
import { useOneRepMaxes } from '../lib/useOneRepMaxes.ts'

/** One workout of a saved program, where its sets are logged. */
export function WorkoutPage() {
  const { id = '', week = '', day = '' } = useParams()
  const { data, error, update } = useLoad(id, () => getProgramWithLogs(id))
  const maxes = useOneRepMaxes()
  if (!data) return <Loading error={error} />

  const number = Number(week)
  const settings = data.saved.program.weeks[number - 1]
  const workout = settings?.workouts.find((workout) => workout.day === day)
  if (!workout) return <ErrorText>This program has no such workout.</ErrorText>

  const logged = countLogged(data, number, workout)
  return (
    <>
      <p className="back">
        <Link to={`/programs/${id}?week=${week}`}>{data.saved.name}</Link>
      </p>
      <h1>
        Week {week}, {capitalize(day)}
      </h1>
      <p>
        <IntensityLabel {...settings} />
      </p>
      <OneRepMaxes
        exercises={liftsWithPercents({ weeks: [{ ...settings, workouts: [workout] }] })}
        loaded={maxes}
      />
      <WorkoutLogs
        key={`${week} ${day}`}
        data={data}
        week={number}
        workout={workout}
        maxes={maxes.data}
        update={update}
      />
      <p role="status" className="progress">
        {logged} of {workout.exercises.length} exercises logged
      </p>
      <Link className="button" to={`/programs/${id}`}>
        Back to the program
      </Link>
    </>
  )
}

interface LogsProps {
  data: ProgramWithLogs
  week: number
  workout: Workout
  maxes?: OneRepMax[]
  update: (change: (data: ProgramWithLogs) => ProgramWithLogs) => void
}

/** Replaces the log with the same id, or adds it. */
const withLog = <T extends { id: number }>(logs: T[], log: T) => [
  ...logs.filter((other) => other.id !== log.id),
  log,
]

function WorkoutLogs({ data, week, workout, maxes, update }: LogsProps) {
  const { day } = workout
  const { saved, topSets, regularSets, mobility } = data
  const isHere = (log: { week: number; day: Day }) => log.week === week && log.day === day
  const [date, setDate] = useState(() => {
    const log = topSets.find(isHere) ?? regularSets.find(isHere) ?? mobility.find(isHere)
    return log?.performed_on ?? today()
  })

  return (
    <>
      <label className="date">
        Date
        <input
          type="date"
          required
          value={date}
          // Without a date, nothing could be saved.
          onChange={(event) => event.target.value && setDate(event.target.value)}
        />
      </label>
      {workout.exercises.map((exercise) => {
        const shared = {
          programId: saved.id,
          place: { week, day, exercise: exercise.name },
          exercise,
          date,
        }
        return (
          <article key={exercise.name} className="card">
            <h2>{exercise.name}</h2>
            <PlannedSets exercise={exercise} oneRepMax={findMax(maxes, exercise.name)} />
            {exercise.top_set ? (
              <TopSetCard
                {...shared}
                log={findLog(topSets, week, day, exercise.name)}
                onLog={(log) =>
                  update((data) => ({ ...data, topSets: withLog(data.topSets, log) }))
                }
              />
            ) : (
              <RegularSetsCard
                {...shared}
                log={findLog(regularSets, week, day, exercise.name)}
                onLog={(log) =>
                  update((data) => ({ ...data, regularSets: withLog(data.regularSets, log) }))
                }
              />
            )}
          </article>
        )
      })}
      {workout.mobility && (
        <MobilityCard
          programId={saved.id}
          week={week}
          day={day}
          date={date}
          drills={workout.mobility}
          logs={mobility.filter(isHere)}
          onChange={(logs) =>
            update((data) => ({
              ...data,
              mobility: [...data.mobility.filter((log) => !isHere(log)), ...logs],
            }))
          }
        />
      )}
    </>
  )
}
