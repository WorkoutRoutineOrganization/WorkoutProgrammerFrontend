import { useState } from 'react'
import { Link } from 'react-router'
import type { Muscle, ProgramCoverage, WeeksCoverage } from '../api.ts'
import type { ShownQuality } from '../lib/coverage.ts'
import {
  MUSCLES,
  MUSCLE_NAMES,
  QUALITIES,
  QUALITY_NAMES,
  SHADE_NAMES,
  averageWeek,
  setsNumber,
  shade,
  untrained,
  weeksWithSets,
} from '../lib/coverage.ts'
import { plural } from '../lib/format.ts'
import { BodyMap } from './BodyMap.tsx'
import { MuscleRadar } from './MuscleRadar.tsx'

interface Props {
  planned: WeeksCoverage
  /** What was logged, for a saved program. */
  done?: ProgramCoverage['done']
}

/** Diagrams of the muscles and qualities that a program trains. */
export function CoveragePanel({ planned, done }: Props) {
  const [showsDone, setShowsDone] = useState(false)
  const [quality, setQuality] = useState<ShownQuality>('sets')
  // Counted from 1, or `undefined` for the average.
  const [chosenWeek, setChosenWeek] = useState<number>()
  const [muscle, setMuscle] = useState<Muscle>()

  const isDone = showsDone && done !== undefined
  const source = isDone ? done : planned
  // Weeks can be removed while this is shown.
  const week = chosenWeek !== undefined && source.weeks[chosenWeek - 1] ? chosenWeek : undefined
  // Weeks that aren't trained yet would pull the average of the logged sets down.
  const loggedWeeks = done ? weeksWithSets(done) : []
  const averaged = isDone ? loggedWeeks : source.weeks.map((_, index) => index + 1)
  const numbers = week === undefined ? averaged : [week]
  const isEmpty = numbers.length === 0

  const shown = isEmpty ? undefined : averageWeek(source, numbers)
  const plan = isDone && shown ? averageWeek(planned, numbers) : undefined
  const missing = shown ? untrained(shown) : []

  const text = (sets: number, planned?: number) =>
    planned === undefined
      ? sets === 0
        ? '–'
        : setsNumber(sets)
      : planned === 0 && sets === 0
        ? '–'
        : // The space without a width lets it wrap in a narrow column.
          `${setsNumber(sets)}/\u200b${setsNumber(planned)}`

  return (
    <div className="card coverage">
      <div className="coverage-filters">
        {done && (
          <div className="segments" role="group" aria-label="Planned or done">
            <button type="button" aria-pressed={!isDone} onClick={() => setShowsDone(false)}>
              Planned
            </button>
            <button type="button" aria-pressed={isDone} onClick={() => setShowsDone(true)}>
              Done
            </button>
          </div>
        )}
        {source.weeks.length > 1 && (
          <select
            aria-label="Weeks to show"
            value={week ?? ''}
            onChange={({ target }) =>
              setChosenWeek(target.value === '' ? undefined : Number(target.value))
            }
          >
            <option value="">
              {isDone ? 'Average of the logged weeks' : 'Average of all weeks'}
            </option>
            {source.weeks.map((_, index) => (
              <option key={index} value={index + 1}>
                Week {index + 1}
              </option>
            ))}
          </select>
        )}
      </div>

      {!shown ? (
        <p>Nothing is logged yet. Log a workout to see what it trained.</p>
      ) : (
        <>
          <div className="segments" role="group" aria-label="Quality to show on the body">
            {QUALITIES.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === quality}
                onClick={() => setQuality(name)}
              >
                {QUALITY_NAMES[name]}
              </button>
            ))}
          </div>
          <div className="coverage-diagrams">
            <div>
              <BodyMap
                muscles={shown.muscles}
                quality={quality}
                chosen={muscle}
                onChoose={setMuscle}
              />
              <p className="readout" aria-hidden="true">
                {muscle ? (
                  <>
                    <strong>
                      {text(shown.muscles[muscle][quality], plan?.muscles[muscle][quality])}
                    </strong>{' '}
                    {MUSCLE_NAMES[muscle]}, {QUALITY_NAMES[quality].toLowerCase()}
                  </>
                ) : (
                  <span className="muted">Tap a muscle for its sets.</span>
                )}
              </p>
              <ul className="shades" aria-label="Sets a week">
                {SHADE_NAMES.map((name, index) => (
                  <li key={name}>
                    <span className={`swatch shade-${index}`} /> {name}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Sets a week for each muscle</h3>
              <MuscleRadar
                shown={shown}
                plan={plan}
                quality={quality}
                chosen={muscle}
                onChoose={setMuscle}
              />
              {plan && (
                <ul className="shades">
                  <li>
                    <span className="line" /> Done
                  </li>
                  <li>
                    <span className="line dashed" /> Planned
                  </li>
                </ul>
              )}
              <p className="muted">
                Compare how far each point is from the middle, not the size of the shape. The scale
                changes with the quality.
              </p>
            </div>
          </div>
          <table>
            <caption>Sets a week for each muscle{isDone && ', done / planned'}</caption>
            <thead>
              <tr>
                <th scope="col">Muscle</th>
                {QUALITIES.map((name) => (
                  <th key={name} scope="col" className={name === quality ? 'current' : ''}>
                    <span>{QUALITY_NAMES[name]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MUSCLES.map((name) => (
                <tr
                  key={name}
                  className={name === muscle ? 'current' : ''}
                  onPointerEnter={() => setMuscle(name)}
                >
                  <th scope="row">{MUSCLE_NAMES[name]}</th>
                  {QUALITIES.map((quality) => (
                    <td key={quality}>
                      <span className={`cell shade-${shade(shown.muscles[name][quality])}`}>
                        {text(shown.muscles[name][quality], plan?.muscles[name][quality])}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {missing.length > 0 && (
            <p>
              <strong>No sets:</strong>{' '}
              {missing.map((muscle) => MUSCLE_NAMES[muscle]).join(', ')}.
            </p>
          )}
          {shown.total.other > 0 && (
            <p className="muted">
              {setsNumber(shown.total.other)} of {plural(shown.total.sets, 'set')} a week
              {shown.total.other === 1 ? ' is' : ' are'} too light for max strength and too far from
              failure to build much muscle. Such sets only count under all sets.
            </p>
          )}
        </>
      )}

      {source.not_counted.length > 0 && (
        <p className="note">
          Not counted: {source.not_counted.join(', ')}. Choose the muscles on the{' '}
          <Link to="/exercises">exercises page</Link>.
        </p>
      )}
      {source.weeks.length > 1 && !(isDone && loggedWeeks.length === 0) && (
        <WeekBars
          planned={planned}
          done={isDone ? done : undefined}
          week={week}
          onWeek={(number) => setChosenWeek(number === week ? undefined : number)}
        />
      )}
      <HowSetsCount />
    </div>
  )
}

interface WeekBarsProps {
  planned: WeeksCoverage
  done?: WeeksCoverage
  week?: number
  onWeek: (week: number) => void
}

const BAR_QUALITIES = QUALITIES.filter((quality) => quality !== 'sets')

/** The sets for each quality from week to week, on one scale. */
function WeekBars({ planned, done, week, onWeek }: WeekBarsProps) {
  const all = [...planned.weeks, ...(done?.weeks ?? [])]
  const highest = Math.max(
    1,
    ...all.flatMap(({ total }) => BAR_QUALITIES.map((quality) => total[quality])),
  )
  const hasNumbers = planned.weeks.length <= 8
  const height = (sets: number) => ({ height: `${(sets / highest) * 100}%` })
  return (
    <section className="week-bars" aria-label="Sets in each week">
      <h3>Week by week</h3>
      <p className="muted">
        Sets of all exercises, each counted once.
        {done && ' The pale bars are what was planned.'}
      </p>
      {BAR_QUALITIES.map((quality) => (
        <div key={quality}>
          <h4>{QUALITY_NAMES[quality]}</h4>
          <div className="bars">
            {planned.weeks.map(({ total }, index) => {
              const number = index + 1
              const plannedSets = total[quality]
              const sets = done ? done.weeks[index].total[quality] : plannedSets
              const label = done
                ? `${setsNumber(sets)} of ${setsNumber(plannedSets)}`
                : setsNumber(sets)
              return (
                <button
                  key={number}
                  type="button"
                  aria-pressed={number === week}
                  aria-label={`Week ${number}: ${label} sets`}
                  title={`Week ${number}: ${label} sets`}
                  onClick={() => onWeek(number)}
                >
                  {hasNumbers && <span>{setsNumber(sets)}</span>}
                  <span className="track">
                    {done && <span className="bar pale" style={height(plannedSets)} />}
                    <span className="bar" style={height(sets)} />
                  </span>
                  {hasNumbers && <span className="muted">{number}</span>}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}

function HowSetsCount() {
  return (
    <details>
      <summary>How sets are counted</summary>
      <ul>
        <li>
          A set counts as one for the muscles an exercise trains directly, and as half for those
          that only assist. This{' '}
          <a href="https://sportrxiv.org/index.php/server/preprint/view/460">
            fitted the research best
          </a>{' '}
          for muscle growth and strength.
        </li>
        <li>
          <strong>Max strength:</strong>{' '}
          <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7927075/">1 to 5 reps at 80% of the 1RM or more</a>.
        </li>
        <li>
          <strong>Max power:</strong> every set of a competition or max power exercise. They still
          build some strength and muscle, which isn&rsquo;t shown.
        </li>
        <li>
          <strong>Hypertrophy:</strong> 5 reps or more, with at most 5 left, and all volume
          dropsets. Growth{' '}
          <a href="https://sportrxiv.org/index.php/server/preprint/view/295">
            increases gradually closer to failure
          </a>
          , so this limit is a simplification.
        </li>
        <li>
          <strong>Strength endurance:</strong> 15 reps or more, with at most 5 left. The{' '}
          <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7927075/">evidence is mixed</a> on
          whether long sets build it better than heavy ones.
        </li>
        <li>
          One set can train two qualities, such as hypertrophy together with max strength or
          strength endurance.
        </li>
        <li>The shades only compare muscles. They aren&rsquo;t targets.</li>
      </ul>
    </details>
  )
}
