import { useState } from 'react'
import { Link, useParams } from 'react-router'
import type { PlannedPlace, ProgramWithLogs, Workout } from '../api.ts'
import { getProgramWithLogs } from '../api.ts'
import { IntensityLabel } from '../components/IntensityLabel.tsx'
import { PlannedSets } from '../components/PlannedSets.tsx'
import { RegularSetsCard } from '../components/RegularSetsCard.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import { TopSetCard } from '../components/TopSetCard.tsx'
import { capitalize, today } from '../lib/format.ts'
import { countLogged, findLog } from '../lib/progress.ts'
import { useLoad } from '../lib/useLoad.ts'

/** One workout of a saved program, where its sets are logged. */
export function WorkoutPage() {
  const { id = '', week = '', day = '' } = useParams()
  const { data, error, update } = useLoad(id, () => getProgramWithLogs(id))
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
      <WorkoutLogs key={`${week} ${day}`} data={data} week={number} workout={workout} update={update} />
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
  update: (change: (data: ProgramWithLogs) => ProgramWithLogs) => void
}

/** Replaces the log with the same id, or adds it. */
const withLog = <T extends { id: number }>(logs: T[], log: T) => [
  ...logs.filter((other) => other.id !== log.id),
  log,
]

function WorkoutLogs({ data, week, workout, update }: LogsProps) {
  const { day } = workout
  const { saved, topSets, regularSets } = data
  const [date, setDate] = useState(() => {
    const isHere = (log: PlannedPlace) => log.week === week && log.day === day
    return (topSets.find(isHere) ?? regularSets.find(isHere))?.performed_on ?? today()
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
            <PlannedSets exercise={exercise} />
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
    </>
  )
}
