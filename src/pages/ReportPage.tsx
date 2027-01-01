import { Link, useParams, useSearchParams } from 'react-router'
import type { BlockReport, Week } from '../api.ts'
import { getProgram, getReport } from '../api.ts'
import { GuidedPanel } from '../components/GuidedPanel.tsx'
import { LiftChart } from '../components/LiftChart.tsx'
import { Loading } from '../components/Status.tsx'
import { REPORT_GUIDE, REPORT_NOTES } from '../components/guides.tsx'
import { shareDone, signed } from '../lib/heaviness.ts'
import {
  cautions,
  changeText,
  effortAnswer,
  reading,
  resultAnswer,
  weeksText,
  workAnswer,
} from '../lib/report.ts'
import { useLoad } from '../lib/useLoad.ts'

/** How the blocks of a saved program went. */
export function ReportPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const { data, error } = useLoad(id, async () => {
    const [saved, { blocks }] = await Promise.all([getProgram(id), getReport(id)])
    return { saved, blocks }
  })
  if (!data) return <Loading error={error} />

  const { saved, blocks } = data
  const chosen = Number(params.get('block'))
  const block = blocks.find(({ number }) => number === chosen) ?? blocks[blocks.length - 1]
  return (
    <>
      <Link className="back" to={`/programs/${id}`}>
        {saved.name}
      </Link>
      <h1>{!block || block.is_finished ? 'How it went' : 'How it is going'}</h1>
      {blocks.length > 1 && (
        <label className="block-choice">
          Block
          <select
            value={block.number}
            onChange={({ target }) => setParams({ block: target.value }, { replace: true })}
          >
            {blocks.map((block) => (
              <option key={block.number} value={block.number}>
                Block {block.number}, {weeksText(block)}
              </option>
            ))}
          </select>
        </label>
      )}
      {block ? (
        <Report key={block.number} block={block} weeks={saved.program.weeks} />
      ) : (
        <p>Nothing is logged yet. Log a workout to see how it goes.</p>
      )}
    </>
  )
}

function Report({ block, weeks }: { block: BlockReport; weeks: Week[] }) {
  const { title, text } = reading(block)
  const answers = [
    { question: 'Was it done?', ...workAnswer(block) },
    { question: 'Was it as hard as planned?', ...effortAnswer(block) },
    { question: 'Did you get stronger?', ...resultAnswer(block) },
  ]
  const notes = cautions(block.lifts)
  const followed = block.lifts.flatMap(({ exercise, strength }) =>
    strength && strength.weeks.length > 1 ? [{ exercise, strength }] : [],
  )
  return (
    <>
      {!block.is_finished && (
        <p className="muted">
          This block isn&rsquo;t finished. Only workouts up to the last logged one count.
        </p>
      )}
      <section className="card reading" aria-label="What this suggests">
        <h2>
          {!block.is_finished && 'So far: '}
          {title}
        </h2>
        <p>{text}</p>
        <p className="muted">
          This is our reading of your logs, not a tested rule. Logs can&rsquo;t show what caused a
          change.
        </p>
      </section>
      <div className="answers">
        {answers.map(({ question, title, details }) => (
          <section key={question} className="card">
            <h2>{question}</h2>
            <p className="figure">{title}</p>
            <ul>
              {details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <h2>Each lift</h2>
      <GuidedPanel
        id="report"
        className="adherence report"
        metrics={REPORT_GUIDE}
        notes={REPORT_NOTES}
      >
        <table>
          <caption>Compared with the plan, in {weeksText(block)}</caption>
          <thead>
            <tr>
              <th scope="col">Lift</th>
              <th scope="col">Sets done</th>
              <th scope="col">Weight lifted</th>
              <th scope="col">RPE against target</th>
              <th scope="col">Estimated 1RM</th>
            </tr>
          </thead>
          <tbody>
            {block.lifts.map((lift) => (
              <tr key={lift.exercise}>
                <th scope="row">
                  {lift.exercise}
                  {notes.some(({ lifts }) => lifts.includes(lift.exercise)) && '*'}
                </th>
                <td>{shareDone(lift) ?? 0}%</td>
                <td>{lift.volume_percent === null ? '–' : `${Math.round(lift.volume_percent)}%`}</td>
                <td>{lift.rpe_difference === null ? '–' : signed(lift.rpe_difference)}</td>
                <td>{changeText(lift)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {notes.map(({ lifts, text }) => (
          <p key={text} className="muted">
            * {lifts.join(', ')}: {text}
          </p>
        ))}
        {followed.length > 0 && (
          <>
            <h3>Estimated 1RMs</h3>
            <div className="lifts">
              {followed.map(({ exercise, strength }) => (
                <LiftChart
                  key={exercise}
                  lift={{
                    exercise,
                    state: null,
                    weeks: strength.weeks.map((week) => ({ ...week, block: block.number })),
                  }}
                  weeks={weeks}
                />
              ))}
            </div>
          </>
        )}
      </GuidedPanel>
    </>
  )
}
