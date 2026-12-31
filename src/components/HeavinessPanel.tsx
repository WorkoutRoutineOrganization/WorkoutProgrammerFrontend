import type { ReactNode } from 'react'
import { useState } from 'react'
import type { LiftHeaviness } from '../api.ts'
import { setsNumber } from '../lib/coverage.ts'
import { plural, sameName, shortDay } from '../lib/format.ts'
import type { Heaviness } from '../lib/heaviness.ts'
import {
  averageHeaviness,
  heavinessByWeek,
  liftNames,
  liftsWithPercent,
  weeksWithSets,
} from '../lib/heaviness.ts'
import { PlanFilters } from './PlanFilters.tsx'
import { WeekColumns } from './WeekColumns.tsx'

/** The percentages at the bottom and top of the chart of averages. */
const LOWEST = 50
const HIGHEST = 100

interface Props {
  /** The lifts in each week. */
  planned: LiftHeaviness[][]
  /** What was logged, for a saved program. */
  done?: LiftHeaviness[][]
}

/** The intensity of each lift, and a comparison of the weeks by it and by their INOL. */
export function HeavinessPanel({ planned, done }: Props) {
  const [showsDone, setShowsDone] = useState(false)
  // Counted from 1, or `undefined` for the average.
  const [chosenWeek, setWeek] = useState<number>()
  const [chosenLift, setLift] = useState('')

  const names = liftsWithPercent(planned)
  if (names.length === 0) {
    return (
      <div className="card coverage">
        <p>No lift has a percentage of the 1RM here. The sets only go by the reps left.</p>
      </div>
    )
  }

  const isDone = showsDone && done !== undefined
  const source = isDone ? done : planned
  // Weeks and lifts can be removed while they are shown.
  const week = chosenWeek !== undefined && source[chosenWeek - 1] ? chosenWeek : undefined
  const lift = names.find((name) => sameName(name, chosenLift))
  const loggedWeeks = done ? weeksWithSets(done) : []
  const averaged = isDone ? loggedWeeks : source.map((_, index) => index + 1)
  const numbers = week === undefined ? averaged : [week]

  const withoutPercent = liftNames(planned).filter(
    (name) => !names.some((other) => sameName(name, other)),
  )
  const withoutMax = isDone
    ? names.filter((name) => averageHeaviness(done, name, loggedWeeks).sets_without_one_rep_max > 0)
    : []

  return (
    <div className="card coverage heaviness">
      <PlanFilters
        weekCount={source.length}
        week={week}
        onWeek={setWeek}
        allWeeks={isDone ? 'Average of the logged weeks' : 'Average of all weeks'}
        isDone={isDone}
        onDone={done && setShowsDone}
      />
      {withoutMax.length > 0 && (
        <p className="note">
          Enter a 1RM for {withoutMax.join(', ')} to see how heavy the logged sets were.
        </p>
      )}
      {numbers.length === 0 ? (
        <p>Nothing is logged yet. Log a workout to see how heavy it was.</p>
      ) : (
        <LiftTable
          names={names}
          source={source}
          plan={isDone ? planned : undefined}
          numbers={numbers}
        />
      )}
      {source.length > 1 && !(isDone && loggedWeeks.length === 0) && (
        <section className="week-bars" aria-label="Weeks compared">
          <div className="title">
            <h3>Compare weeks</h3>
            <select
              aria-label="Lift to compare"
              value={lift ?? ''}
              onChange={({ target }) => setLift(target.value)}
            >
              <option value="">All lifts</option>
              {names.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <WeekCharts
            planned={heavinessByWeek(planned, lift ? [lift] : names)}
            done={isDone ? heavinessByWeek(done, lift ? [lift] : names) : undefined}
            week={week}
            onWeek={setWeek}
          />
        </section>
      )}
      {week !== undefined && <Workouts lifts={source[week - 1]} week={week} lift={lift} />}
      {withoutPercent.length > 0 && (
        <p className="muted">
          Without a percentage, so not shown: {withoutPercent.join(', ')}.
        </p>
      )}
      <HowToRead />
    </div>
  )
}

interface TableProps {
  names: string[]
  source: LiftHeaviness[][]
  /** The plan to compare with, when `source` has the logged sets. */
  plan?: LiftHeaviness[][]
  /** The weeks to average, counted from 1. */
  numbers: number[]
}

const percent = (value: number | null) => (value === null ? '–' : `${Math.round(value)}%`)

function LiftTable({ names, source, plan, numbers }: TableProps) {
  return (
    <table>
      <caption>
        {numbers.length > 1 ? 'An average week' : `Week ${numbers[0]}`}
        {plan && ', done / planned'}
      </caption>
      <thead>
        <tr>
          <th scope="col">Lift</th>
          <th scope="col">Average intensity</th>
          <th scope="col">Reps at 80%+</th>
          <th scope="col">Reps at 90%+</th>
          <th scope="col">INOL</th>
        </tr>
      </thead>
      <tbody>
        {names.map((name) => {
          const lift = averageHeaviness(source, name, numbers)
          const planned = plan && averageHeaviness(plan, name, numbers)
          const cell = (text: (lift: Heaviness) => string) =>
            // The space without a width lets it wrap in a narrow column.
            planned ? `${lift.reps === 0 ? '–' : text(lift)}/\u200b${text(planned)}` : text(lift)
          return (
            <tr key={name}>
              <th scope="row">
                {name}
                {lift.sets_without_percent > 0 && (
                  <span className="muted">
                    {' '}
                    {numbers.length > 1 ? 'Some sets' : plural(lift.sets_without_percent, 'set')}{' '}
                    not included
                  </span>
                )}
              </th>
              <td>{cell((lift) => percent(lift.average_percent))}</td>
              <td>{cell((lift) => setsNumber(lift.reps_at_80))}</td>
              <td>{cell((lift) => setsNumber(lift.reps_at_90))}</td>
              <td>{cell((lift) => lift.inol.toFixed(1))}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

interface ChartsProps {
  /** One for each week. */
  planned: Heaviness[]
  done?: Heaviness[]
  week?: number
  onWeek: (week?: number) => void
}

function WeekCharts({ planned, done, week, onWeek }: ChartsProps) {
  const shown = done ?? planned
  const all = [...planned, ...shown]
  const mostInol = Math.max(0.1, ...all.map(({ inol }) => inol))
  const mostReps = Math.max(1, ...all.map(({ reps_at_80 }) => reps_at_80))
  const inolHeight = (inol: number) => ({ height: `${(inol / mostInol) * 100}%` })
  const repsHeight = (reps: number) => ({ height: `${(reps / mostReps) * 100}%` })
  const place = (average: number) => ({
    bottom: `${Math.min(100, Math.max(0, ((average - LOWEST) / (HIGHEST - LOWEST)) * 100))}%`,
  })
  const isPartial = shown.some(({ sets_without_percent }) => sets_without_percent > 0)
  const star = ({ sets_without_percent }: Heaviness) => (sets_without_percent > 0 ? '*' : '')

  /** The columns of one chart. A week without logged reps has no numbers. */
  const columns = (
    text: (lift: Heaviness) => string,
    unit: string,
    marks: (lift: Heaviness, plan?: Heaviness) => ReactNode,
  ) =>
    shown.map((lift, index) => {
      const plan = done && planned[index]
      return {
        text: lift.reps === 0 ? '–' : text(lift),
        label: `${lift.reps === 0 ? 'nothing' : text(lift)}${plan ? ` of ${text(plan)}` : ''} ${unit}`,
        marks: marks(lift, plan),
      }
    })

  return (
    <>
      {done && <p className="muted">The pale marks are what was planned.</p>}
      <WeekColumns
        title="INOL: volume and intensity in one"
        week={week}
        onWeek={onWeek}
        columns={columns(
          (lift) => `${lift.inol.toFixed(1)}${star(lift)}`,
          'INOL',
          (lift, plan) => (
            <>
              {plan && <span className="bar pale" style={inolHeight(plan.inol)} />}
              <span className="bar" style={inolHeight(lift.inol)} />
            </>
          ),
        )}
      />
      {isPartial && (
        <p className="muted">
          * Sets that only go by the reps left aren&rsquo;t included, so the week is harder than
          its INOL.
        </p>
      )}
      <WeekColumns
        title={`Average intensity, from ${LOWEST}% to ${HIGHEST}%`}
        week={week}
        onWeek={onWeek}
        columns={columns(
          (lift) => percent(lift.average_percent),
          'on average',
          (lift, plan) => (
            <>
              {plan && plan.average_percent !== null && (
                <span className="point pale" style={place(plan.average_percent)} />
              )}
              {lift.average_percent !== null && (
                <span className="point" style={place(lift.average_percent)} />
              )}
            </>
          ),
        )}
      />
      <WeekColumns
        title="Reps at 80% or more"
        week={week}
        onWeek={onWeek}
        columns={columns(
          (lift) => `${lift.reps_at_80}`,
          'reps at 80% or more',
          (lift, plan) => (
            <>
              {plan && <span className="bar pale" style={repsHeight(plan.reps_at_80)} />}
              <span className="bar from-80" style={repsHeight(lift.reps_at_80)} />
              <span className="bar from-90" style={repsHeight(lift.reps_at_90)} />
            </>
          ),
        )}
      />
      <ul className="shades">
        <li>
          <span className="swatch from-80" /> 80 to under 90%
        </li>
        <li>
          <span className="swatch from-90" /> 90% or more
        </li>
      </ul>
    </>
  )
}

/** The INOL of each workout in a week. */
function Workouts({ lifts, week, lift }: { lifts: LiftHeaviness[]; week: number; lift?: string }) {
  const shown = lifts.filter(
    ({ exercise, workouts }) =>
      workouts.length > 0 && (lift === undefined || sameName(exercise, lift)),
  )
  if (shown.length === 0) return null
  return (
    <section>
      <h3>INOL of each workout in week {week}</h3>
      <ul className="workout-inol">
        {shown.map(({ exercise, workouts }) => (
          <li key={exercise}>
            {exercise}:{' '}
            {workouts.map(({ day, inol }) => `${shortDay(day)} ${inol.toFixed(1)}`).join(', ')}
          </li>
        ))}
      </ul>
    </section>
  )
}

function HowToRead() {
  return (
    <details>
      <summary>How to read this</summary>
      <ul>
        <li>
          <strong>Average intensity</strong> is the average percentage of the 1RM over all reps.
          Heavier loads{' '}
          <a href="https://link.springer.com/article/10.1007/s40279-024-02006-3">
            tend to build more strength
          </a>
          , partly because the tests are heavy too.
        </li>
        <li>
          <strong>INOL</strong> is the reps divided by 100 minus the percentage, added up over all
          sets. Use it to compare weeks of the same lift. For all lifts it is their sum, which only
          makes sense between weeks with the same lifts.
        </li>
        <li>
          Its author{' '}
          <a href="https://www.elitefts.com/wp/wp-content/uploads/2022/03/Hristove-article.pdf">
            gives these limits
          </a>{' '}
          for one lift. In a workout, 0.4 to 1 is doable and 1 to 2 is tough. In a week, under 2 is
          easy, 2 to 3 is tough and 3 to 4 is brutal. They are one coach&rsquo;s rules of thumb, not
          tested research.
        </li>
        <li>
          Sets that only go by the reps left have no percentage, so they aren&rsquo;t included.
        </li>
        <li>
          Logged sets use their weight and your current 1RM. When you change the 1RM, earlier weeks
          change too.
        </li>
      </ul>
    </details>
  )
}
