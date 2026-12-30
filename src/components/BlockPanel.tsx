import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { NextWeek, ProgramWithLogs, Progress, SavedProgram, Week } from '../api.ts'
import { addWeek, getProgress, removeWeek } from '../api.ts'
import { suggestionText } from '../lib/emerging.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'
import { LiftChart } from './LiftChart.tsx'
import { ErrorText, Loading } from './Status.tsx'

interface Props {
  data: ProgramWithLogs
  onChange: (saved: SavedProgram) => void
}

/** How a program that follows emerging strategies is going, and what can come next. */
export function BlockPanel({ data, onChange }: Props) {
  const { saved, topSets, regularSets } = data
  const { weeks } = saved.program
  const { data: progress, error: loadError } = useLoad(`${saved.id}`, () => getProgress(saved.id))
  const { isBusy, error, run } = useAction()
  if (!progress) return <Loading error={loadError} />

  const { suggestion, block } = progress
  const { title, reason } = suggestionText(progress)
  const add = (next: NextWeek) =>
    run(async () => onChange(await addWeek(saved.id, weeks.length, next)))
  const look = (choice: Progress['suggestion']) => (suggestion === choice ? 'primary' : undefined)

  const choices: { choice: Progress['suggestion']; button: ReactNode }[] = [
    {
      choice: 'repeat',
      // After easier weeks, the same week again is a new block.
      button: block.phase === 'development' && (
        <button
          key="repeat"
          type="button"
          className={look('repeat')}
          disabled={isBusy}
          onClick={() => add({ next: 'repeat' })}
        >
          Repeat the week
        </button>
      ),
    },
    {
      choice: 'easier_week',
      button: (
        <button
          key="easier"
          type="button"
          className={look('easier_week')}
          disabled={isBusy}
          onClick={() => add({ next: 'easier_week' })}
        >
          Add an easier week
        </button>
      ),
    },
    {
      choice: 'new_block',
      button: (
        <Link
          key="new"
          className={`button ${look('new_block') ?? ''}`}
          to={`/programs/${saved.id}/new-block`}
        >
          Start a new block
        </Link>
      ),
    },
  ]
  // The suggested one comes first.
  const buttons = [
    ...choices.filter(({ choice }) => choice === suggestion),
    ...choices.filter(({ choice }) => choice !== suggestion),
  ].map(({ button }) => button)

  const isLogged = [...topSets, ...regularSets].some((log) => log.week === weeks.length)
  const canRemove = weeks.length > 1 && !isLogged

  return (
    <section aria-label="What to do next" className="block-panel">
      <div className="card">
        <h2>{title}</h2>
        <p>{reason}</p>
        {suggestion === 'finish_week' ? (
          <details>
            <summary>Go on without finishing it</summary>
            <div className="buttons">{buttons}</div>
          </details>
        ) : (
          <div className="buttons">{buttons}</div>
        )}
        {canRemove && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => run(async () => onChange(await removeWeek(saved.id, weeks.length)))}
          >
            Take back week {weeks.length}
          </button>
        )}
        <ErrorText>{error}</ErrorText>
      </div>
      <Lifts progress={progress} weeks={weeks} />
    </section>
  )
}

function Lifts({ progress: { lifts }, weeks }: { progress: Progress; weeks: Week[] }) {
  if (lifts.length === 0) return null
  return (
    <>
      <h2>Estimated 1RMs</h2>
      <div className="lifts">
        {lifts.map((lift) => (
          <LiftChart key={lift.exercise} lift={lift} weeks={weeks} />
        ))}
      </div>
      <details>
        <summary>Show as a table</summary>
        <div className="scroll">
          <table>
            <caption>Estimated 1RM in kg, by week</caption>
            <thead>
              <tr>
                <th scope="col">Week</th>
                {lifts.map((lift) => (
                  <th key={lift.exercise} scope="col">
                    {lift.exercise}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map(({ block }, index) => (
                <tr key={index}>
                  <th scope="row">
                    {index + 1}
                    {block?.phase === 'easier' && ' (easier)'}
                  </th>
                  {lifts.map((lift) => (
                    <td key={lift.exercise}>
                      {lift.weeks.find(({ week }) => week === index + 1)
                        ?.estimated_one_rep_max_kg ?? '–'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="muted">
        Worked out from the weight, reps and RPE of your top sets, from RPE 7 up. A single estimate
        can easily be a few percent off, so look at the direction over several weeks.
      </p>
    </>
  )
}
