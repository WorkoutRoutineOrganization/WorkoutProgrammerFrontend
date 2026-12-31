import { useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import type { RegularSetLog, TopSetLog } from '../api.ts'
import {
  deleteRegularSets,
  deleteTopSet,
  listRegularSets,
  listTopSetExercises,
  listTopSets,
} from '../api.ts'
import { ExerciseSearch } from '../components/ExerciseSearch.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import { shortDay, showDate } from '../lib/format.ts'
import { estimateText, regularSetsText, topSetText } from '../lib/logText.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'

export function HistoryPage() {
  const [params, setParams] = useSearchParams()
  const exercise = params.get('exercise') ?? ''
  const [text, setText] = useState(exercise)
  const { data: names, error } = useLoad('names', listTopSetExercises)

  function show(name: string) {
    setText(name)
    setParams({ exercise: name })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (text.trim()) show(text.trim())
  }

  return (
    <>
      <h1>History</h1>
      <form className="inline" onSubmit={submit}>
        <ExerciseSearch label="Exercise" value={text} onChange={setText} onPick={show} />
        <button>Show</button>
      </form>
      <ErrorText>{error}</ErrorText>
      {names && names.length > 0 && (
        <div className="chips" role="group" aria-label="Exercises with logged top sets">
          {names.map((name) => (
            <button key={name} type="button" onClick={() => show(name)}>
              {name}
            </button>
          ))}
        </div>
      )}
      {exercise ? (
        <ExerciseHistory key={exercise} exercise={exercise} />
      ) : (
        <p className="muted">Pick an exercise to see what you have logged, in every program.</p>
      )}
    </>
  )
}

async function loadHistory(exercise: string) {
  const [topSets, regularSets] = await Promise.all([
    listTopSets(exercise),
    listRegularSets(exercise),
  ])
  return { topSets, regularSets }
}

function ExerciseHistory({ exercise }: { exercise: string }) {
  const { data, error, update } = useLoad(exercise, () => loadHistory(exercise))
  if (!data) return <Loading error={error} />

  const { topSets, regularSets } = data
  if (topSets.length === 0 && regularSets.length === 0) {
    return <p>Nothing is logged for {exercise}.</p>
  }
  return (
    <>
      {topSets.length > 0 && (
        <>
          <h2>Top sets</h2>
          <LogTable
            logs={topSets}
            text={topSetText}
            detail={estimateText}
            remove={deleteTopSet}
            onRemoved={(id) =>
              update((data) => ({ ...data, topSets: data.topSets.filter((log) => log.id !== id) }))
            }
          />
        </>
      )}
      {regularSets.length > 0 && (
        <>
          <h2>Regular sets</h2>
          <LogTable
            logs={regularSets}
            text={regularSetsText}
            remove={deleteRegularSets}
            onRemoved={(id) =>
              update((data) => ({
                ...data,
                regularSets: data.regularSets.filter((log) => log.id !== id),
              }))
            }
          />
        </>
      )}
    </>
  )
}

interface TableProps<T> {
  logs: T[]
  text: (log: T) => string
  /** More to show about a log. */
  detail?: (log: T) => string
  remove: (id: number) => Promise<void>
  onRemoved: (id: number) => void
}

function LogTable<T extends TopSetLog | RegularSetLog>(props: TableProps<T>) {
  const { logs, text, detail, remove, onRemoved } = props
  const { isBusy, error, run } = useAction()

  function confirmRemove(log: T) {
    const date = showDate(log.performed_on)
    if (!confirm(`Delete ${text(log)} from ${date}? This can't be undone.`)) return
    run(async () => {
      await remove(log.id)
      onRemoved(log.id)
    })
  }

  return (
    <>
      <ErrorText>{error}</ErrorText>
      <ul className="logs">
        {logs.map((log) => (
          <li key={log.id}>
            <div>
              <strong>{text(log)}</strong>
              {detail && <span>{detail(log)}</span>}
              <span className="muted">
                {showDate(log.performed_on)},{' '}
                {log.program_name === null
                  ? 'deleted program'
                  : `${log.program_name}, week ${log.week} ${shortDay(log.day)}`}
              </span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              aria-label={`Delete the log from ${showDate(log.performed_on)}`}
              onClick={() => confirmRemove(log)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
