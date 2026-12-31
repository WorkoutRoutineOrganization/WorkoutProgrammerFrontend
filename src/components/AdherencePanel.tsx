import { useState } from 'react'
import type { Adherence } from '../api.ts'
import { capitalize, plural, sameName } from '../lib/format.ts'
import { adherenceOf, liftNames, shareDone, signed } from '../lib/heaviness.ts'
import { GuidedPanel } from './GuidedPanel.tsx'
import { ADHERENCE_GUIDE, ADHERENCE_NOTES } from './guides.tsx'
import { PlanFilters } from './PlanFilters.tsx'
import { RpeAdvice } from './RpeAdvice.tsx'
import { WeekColumns } from './WeekColumns.tsx'

/** How the logs of a saved program compare with its plan. */
export function AdherencePanel({ adherence }: { adherence: Adherence }) {
  const { last_workout, weeks, off_target } = adherence
  const [week, setWeek] = useState<number>()
  const [chosenLift, setLift] = useState('')
  if (!last_workout) {
    return (
      <div className="card coverage">
        <p>Nothing is logged yet. Log a workout to compare it with the plan.</p>
      </div>
    )
  }

  const names = liftNames(weeks)
  const lift = names.find((name) => sameName(name, chosenLift))
  const chosen = week === undefined ? weeks : [weeks[week - 1]]
  const total = adherenceOf(chosen, names)
  const share = shareDone(total)
  const byWeek = weeks.map((lifts) => adherenceOf([lifts], lift ? [lift] : names))
  const highest = Math.max(2, ...byWeek.map(({ rpe_difference }) => Math.abs(rpe_difference ?? 0)))

  return (
    <GuidedPanel
      id="adherence"
      className="adherence"
      metrics={ADHERENCE_GUIDE}
      notes={ADHERENCE_NOTES}
    >
      <PlanFilters
        weekCount={weeks.length}
        week={week}
        onWeek={setWeek}
        allWeeks={`Up to week ${last_workout.week}, ${capitalize(last_workout.day)}`}
      />
      <div>
        <p>
          <strong className="figure">{share ?? 0}%</strong> of the planned sets done
        </p>
        <p className="muted">
          {total.sets_done} of {total.planned_sets} sets
          {week === undefined && weeks.length === 1 && ` up to ${capitalize(last_workout.day)}`}.
          {total.sets_not_logged > 0 &&
            ` ${plural(total.sets_not_logged, 'set')} without a log, skipped or not written down.`}
          {total.extra_sets > 0 && ` ${plural(total.extra_sets, 'extra set')} on top.`}
        </p>
      </div>
      <table>
        <caption>Each lift{week !== undefined && ` in week ${week}`}</caption>
        <thead>
          <tr>
            <th scope="col">Lift</th>
            <th scope="col">Sets done</th>
            <th scope="col">RPE against target</th>
          </tr>
        </thead>
        <tbody>
          {names.map((name) => {
            const lift = adherenceOf(chosen, [name])
            if (lift.planned_sets === 0) return null
            return (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>
                  {lift.sets_done}/{lift.planned_sets}
                  {lift.extra_sets > 0 && ` +${lift.extra_sets}`}
                </td>
                <td>{lift.rpe_difference === null ? '–' : signed(lift.rpe_difference)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {off_target.map((lift) => (
        <RpeAdvice key={lift.exercise} lift={lift} />
      ))}
      {weeks.length > 1 && (
        <section className="week-bars" aria-label="Week by week">
          <div className="title">
            <h3>Week by week</h3>
            <select
              aria-label="Lift to follow"
              value={lift ?? ''}
              onChange={({ target }) => setLift(target.value)}
            >
              <option value="">All lifts</option>
              {names.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          <WeekColumns
            title="Planned sets done"
            week={week}
            onWeek={setWeek}
            columns={byWeek.map((lift) => {
              const share = shareDone(lift)
              return {
                text: share === undefined ? '–' : `${share}%`,
                label: `${lift.sets_done} of ${lift.planned_sets} sets`,
                marks: (
                  <>
                    {share !== undefined && <span className="bar pale" style={{ height: '100%' }} />}
                    <span className="bar" style={{ height: `${share ?? 0}%` }} />
                  </>
                ),
              }
            })}
          />
          <WeekColumns
            title="RPE above or below the target"
            week={week}
            onWeek={setWeek}
            columns={byWeek.map(({ rpe_difference: difference }) => {
              const height = { height: `${(Math.abs(difference ?? 0) / highest) * 50}%` }
              return {
                text: difference === null ? '–' : signed(difference),
                label:
                  difference === null ? 'no RPE to compare' : `RPE ${signed(difference)} on average`,
                marks: (
                  <>
                    <span className="zero" />
                    {difference !== null && difference !== 0 && (
                      <span className={`bar ${difference > 0 ? 'above' : 'below'}`} style={height} />
                    )}
                  </>
                ),
              }
            })}
          />
        </section>
      )}
    </GuidedPanel>
  )
}
