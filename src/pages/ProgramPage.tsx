import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import type { SavedProgram, Workout } from '../api.ts'
import {
  deleteProgram,
  getAdherence,
  getProgramCoverage,
  getProgramReview,
  getProgramWithLogs,
  renameProgram,
} from '../api.ts'
import { AdherencePanel } from '../components/AdherencePanel.tsx'
import { BlockPanel } from '../components/BlockPanel.tsx'
import { CoveragePanel } from '../components/CoveragePanel.tsx'
import { HeavinessPanel } from '../components/HeavinessPanel.tsx'
import { OneRepMaxes } from '../components/OneRepMaxes.tsx'
import { ProgramWeeks } from '../components/ProgramWeeks.tsx'
import { ReviewPanel } from '../components/ReviewPanel.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import { capitalize } from '../lib/format.ts'
import { liftsWithPercents } from '../lib/oneRepMax.ts'
import { countLogged, nextWorkout } from '../lib/progress.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'
import { useOneRepMaxes } from '../lib/useOneRepMaxes.ts'

export function ProgramPage() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const { data, error, update } = useLoad(id, () => getProgramWithLogs(id))
  const maxes = useOneRepMaxes()
  const weekCount = data?.saved.program.weeks.length
  // The logged sets are as heavy as the 1RMs say.
  const coverage = useLoad(`${id} ${weekCount} ${JSON.stringify(maxes.data)}`, () =>
    getProgramCoverage(id),
  )
  const adherence = useLoad(id, () => getAdherence(id))
  if (!data) return <Loading error={error} />

  const { saved } = data
  const next = nextWorkout(saved.program, data)
  const isEmerging = saved.settings.method === 'emerging_strategies'
  const chosen = Number(params.get('week'))
  const week = saved.program.weeks[chosen - 1] ? chosen : (next?.week ?? (isEmerging ? saved.program.weeks.length : 1))
  const path = (week: number, day: string) => `/programs/${id}/weeks/${week}/${day}`

  function workoutLink(week: number, workout: Workout) {
    const logged = countLogged(data!, week, workout)
    const total = workout.exercises.length
    return (
      <Link
        className={`button ${logged === total ? 'complete' : ''}`}
        to={path(week, workout.day)}
        aria-label={`Log ${capitalize(workout.day)}, ${logged} of ${total} exercises logged`}
      >
        {logged === 0 ? 'Log' : logged === total ? 'Logged' : `${logged} of ${total} logged`}
      </Link>
    )
  }

  return (
    <>
      <h1>{saved.name}</h1>
      {next ? (
        <Link className="button primary next" to={path(next.week, next.day)}>
          Train: week {next.week}, {capitalize(next.day)}
        </Link>
      ) : (
        !isEmerging && <p>The last workout of this program is logged.</p>
      )}
      {isEmerging && (
        <BlockPanel
          key={saved.program.weeks.length}
          data={data}
          onChange={(saved) => {
            update((data) => ({ ...data, saved }))
            setParams({ week: `${saved.program.weeks.length}` }, { replace: true })
          }}
        />
      )}
      <OneRepMaxes exercises={liftsWithPercents(saved.program)} loaded={maxes} />
      <ProgramWeeks
        program={saved.program}
        week={week}
        onWeek={(week) => setParams({ week: `${week}` }, { replace: true })}
        maxes={maxes.data}
        workoutAction={workoutLink}
      />
      <h2>Review of the design</h2>
      <ReviewPanel
        key={id}
        program={id}
        designKey={`${id} ${weekCount}`}
        load={(goal) => getProgramReview(id, goal)}
      />
      <h2>What it trains</h2>
      {coverage.data ? <CoveragePanel {...coverage.data} /> : <Loading error={coverage.error} />}
      <h2>How heavy it is</h2>
      {coverage.data ? (
        <HeavinessPanel
          planned={coverage.data.planned.heaviness}
          done={coverage.data.done.heaviness}
        />
      ) : (
        <Loading error={coverage.error} />
      )}
      <h2>Plan against reality</h2>
      {adherence.data ? (
        <AdherencePanel adherence={adherence.data} />
      ) : (
        <Loading error={adherence.error} />
      )}
      <ManageProgram
        saved={saved}
        onRename={(name) => update((data) => ({ ...data, saved: { ...data.saved, name } }))}
      />
    </>
  )
}

interface ManageProps {
  saved: SavedProgram
  onRename: (name: string) => void
}

function ManageProgram({ saved, onRename }: ManageProps) {
  const [name, setName] = useState(saved.name)
  const { isBusy, error, run } = useAction()
  const navigate = useNavigate()

  function rename(event: FormEvent) {
    event.preventDefault()
    run(async () => {
      const renamed = await renameProgram(saved.id, name)
      setName(renamed.name)
      onRename(renamed.name)
    })
  }

  function remove() {
    if (!confirm(`Delete ${saved.name}? This can't be undone. Its logged sets are kept.`)) return
    run(async () => {
      await deleteProgram(saved.id)
      navigate('/', { replace: true })
    })
  }

  return (
    <details className="manage">
      <summary>Change this program</summary>
      <p className="muted">
        {saved.settings.method === 'emerging_strategies'
          ? 'Weeks that are already here keep their sets. To change what you train, start a new block, or a new program, which can also have planned weeks.'
          : 'A saved program keeps its sets. To change them, start a new one from its settings. It can also use emerging strategies.'}
      </p>
      <Link className="button" to={`/programs/new?from=${saved.id}`}>
        New program from this one
      </Link>
      <form className="inline" onSubmit={rename}>
        <label>
          Program name
          <input
            type="text"
            maxLength={100}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <button disabled={isBusy}>Rename</button>
      </form>
      <button type="button" className="danger" disabled={isBusy} onClick={remove}>
        Delete program
      </button>
      <ErrorText>{error}</ErrorText>
    </details>
  )
}
