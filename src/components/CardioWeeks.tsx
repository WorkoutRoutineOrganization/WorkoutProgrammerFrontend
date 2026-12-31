import type { CardioWeek } from '../lib/cardio.ts'
import { RECOMMENDED_MINUTES, countedMinutes } from '../lib/cardio.ts'
import { showDate } from '../lib/format.ts'

/** A date without its year, such as `28 Dec`. */
const shortDate = (date: string) =>
  new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** The cardio of this week in words, and of each recent week in bars. */
export function CardioWeeks({ weeks }: { weeks: CardioWeek[] }) {
  const thisWeek = weeks[weeks.length - 1]
  const { min, max } = RECOMMENDED_MINUTES
  const highest = Math.max(min * 1.2, ...weeks.map(countedMinutes))
  const height = (minutes: number) => ({ height: `${(minutes / highest) * 100}%` })
  return (
    <section className="card cardio-weeks" aria-label="Minutes of cardio">
      <h2>This week</h2>
      <p>
        <strong className="figure">{countedMinutes(thisWeek)}</strong> of {min} to {max} minutes
      </p>
      <p className="muted">
        {thisWeek.easy} easy and {thisWeek.hard} hard. A hard minute counts as two.
      </p>
      <h3>Week by week</h3>
      <div className="cardio-bars">
        <div className="reference" style={{ bottom: `${(min / highest) * 100}%` }}>
          <span>{min}</span>
        </div>
        {weeks.map((week) => {
          const text = `Week of ${showDate(week.start)}: ${week.easy} easy and ${week.hard} hard minutes`
          return (
            <div key={week.start} className="cardio-bar" role="img" aria-label={text} title={text}>
              {countedMinutes(week) > 0 && <span>{countedMinutes(week)}</span>}
              {week.hard > 0 && (
                <div
                  className="hard"
                  style={height(countedMinutes({ ...week, easy: 0 }))}
                />
              )}
              {week.easy > 0 && <div className="easy" style={height(week.easy)} />}
            </div>
          )
        })}
      </div>
      <div className="cardio-dates muted" aria-hidden="true">
        {weeks.map((week) => (
          <span key={week.start}>{shortDate(week.start)}</span>
        ))}
      </div>
      <ul className="shades">
        <li>
          <span className="swatch shade-1" /> Easy
        </li>
        <li>
          <span className="swatch shade-3" /> Hard, counted twice
        </li>
        <li>
          <span className="line dashed" /> {min} minutes
        </li>
      </ul>
      <details>
        <summary>Where these numbers come from</summary>
        <p>
          The{' '}
          <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/">World Health Organization</a>{' '}
          recommends {min} to {max} minutes of moderate activity a week, or half as much vigorous
          activity. Less than that is still better than none. This is advice for health, not for
          lifting more.
        </p>
      </details>
    </section>
  )
}
