import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import type { Intensity, Program, ProgramSettings, Volume, WeekSettings } from '../api.ts'
import { createProgram, getProgram, saveProgram } from '../api.ts'
import { ExerciseEditor } from '../components/ExerciseEditor.tsx'
import { Plates } from '../components/IntensityLabel.tsx'
import { LiveCoverage } from '../components/LiveCoverage.tsx'
import { ProgramWeeks } from '../components/ProgramWeeks.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import type { Draft } from '../lib/draft.ts'
import { copySettings, newDraft, newExercise, toSettings } from '../lib/draft.ts'
import { INTENSITY_NAMES, capitalize } from '../lib/format.ts'
import { forgetDraft, keepDraft, keptDraft } from '../lib/keptDraft.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'
import { useOneRepMaxes } from '../lib/useOneRepMaxes.ts'

const MAX_WEEKS = 52

// Max weeks aren't planned by hand. The app may add them later, to test a 1RM.
const INTENSITIES = (Object.keys(INTENSITY_NAMES) as Intensity[]).filter(
  (intensity) => intensity !== 'max',
)
const VOLUMES: Volume[] = ['low', 'medium', 'high']

/** The form for a new program, which can start from a saved one with `?from=`. */
export function NewProgramPage() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const { data, error } = useLoad(from ?? 'new', async () =>
    from === null
      ? { draft: newDraft(), notes: [] }
      : copySettings((await getProgram(from)).settings),
  )
  return (
    <>
      <h1>New program</h1>
      {data ? (
        <ProgramForm key={from} draftKey={from ?? 'new'} start={data.draft} notes={data.notes} />
      ) : (
        <Loading error={error} />
      )}
    </>
  )
}

interface FormProps {
  /** Tells unfinished drafts apart. */
  draftKey: string
  start: Draft
  notes: string[]
}

function ProgramForm({ draftKey, start, notes }: FormProps) {
  const [draft, setDraft] = useState(() => keptDraft(draftKey) ?? start)
  // The program on the page, with the settings it was made from. It is cleared by any
  // change, so that what is saved is always what is shown.
  const [preview, setPreview] = useState<{ program: Program; settings: ProgramSettings }>()
  const { isBusy, error, setError, run } = useAction()

  function change(draft: Draft) {
    setDraft(draft)
    keepDraft(draftKey, draft)
    setPreview(undefined)
    setError('')
  }

  const { weeks, exercises } = draft

  const changeWeek = (index: number, week: WeekSettings) =>
    change({ ...draft, weeks: weeks.with(index, week) })

  function moveUp(index: number) {
    const moved = exercises.with(index - 1, exercises[index]).with(index, exercises[index - 1])
    change({ ...draft, exercises: moved })
  }

  function create(event: FormEvent) {
    event.preventDefault()
    const settings = toSettings(draft)
    run(async () => setPreview({ program: await createProgram(settings), settings }))
  }

  return (
    <>
      {notes.map((note) => (
        <p key={note} className="note">
          {note}
        </p>
      ))}
      <form onSubmit={create}>
        {/* Changes would otherwise be possible while the old settings are being used. */}
        <fieldset className="plain" disabled={isBusy}>
          <h2>Weeks</h2>
          <ol className="week-settings">
            {weeks.map((week, index) => (
              <li key={index} className="card">
                <span className="number">
                  Week {index + 1} <Plates intensity={week.intensity} />
                </span>
                <select
                  aria-label={`Week ${index + 1} intensity`}
                  value={week.intensity}
                  onChange={({ target }) =>
                    changeWeek(index, { ...week, intensity: target.value as Intensity })
                  }
                >
                  {INTENSITIES.map((intensity) => (
                    <option key={intensity} value={intensity}>
                      {INTENSITY_NAMES[intensity]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={`Week ${index + 1} volume`}
                  value={week.volume}
                  onChange={({ target }) =>
                    changeWeek(index, { ...week, volume: target.value as Volume })
                  }
                >
                  {VOLUMES.map((volume) => (
                    <option key={volume} value={volume}>
                      {capitalize(volume)} volume
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`Remove week ${index + 1}`}
                  disabled={weeks.length === 1}
                  onClick={() => change({ ...draft, weeks: weeks.toSpliced(index, 1) })}
                >
                  ×
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled={weeks.length === MAX_WEEKS}
            onClick={() => change({ ...draft, weeks: [...weeks, weeks[weeks.length - 1]] })}
          >
            Add week
          </button>

          <h2>Exercises for every week</h2>
          <p className="muted">
            On auto, each week&rsquo;s intensity and volume choose. Light weeks never have a top
            set.
          </p>
          <div className="exercises">
            {exercises.map((exercise, index) => (
              <ExerciseEditor
                key={exercise.key}
                exercise={exercise}
                number={index + 1}
                onChange={(exercise) =>
                  change({ ...draft, exercises: exercises.with(index, exercise) })
                }
                onRemove={() => change({ ...draft, exercises: exercises.toSpliced(index, 1) })}
                onMoveUp={index > 0 ? () => moveUp(index) : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => change({ ...draft, exercises: [...exercises, newExercise()] })}
          >
            Add exercise
          </button>

          <div className="buttons end">
            <button className="primary">Preview program</button>
            <button type="button" onClick={() => change(start)}>
              Start over
            </button>
          </div>
        </fieldset>
      </form>
      <ErrorText>{error}</ErrorText>
      <LiveCoverage settings={toSettings(draft)} />
      {preview && <Preview {...preview} onSaved={() => forgetDraft(draftKey)} />}
    </>
  )
}

interface PreviewProps {
  program: Program
  settings: ProgramSettings
  onSaved: () => void
}

function Preview({ program, settings, onSaved }: PreviewProps) {
  const [week, setWeek] = useState(1)
  const { data: maxes } = useOneRepMaxes()
  const [name, setName] = useState('')
  const { isBusy, error, run } = useAction()
  const navigate = useNavigate()

  // On a phone, the preview starts below the screen.
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Newer browsers return a promise here, which an effect can't return.
    top.current?.scrollIntoView()
  }, [])

  function save(event: FormEvent) {
    event.preventDefault()
    run(async () => {
      const saved = await saveProgram(name, settings)
      onSaved()
      navigate(`/programs/${saved.id}`)
    })
  }

  return (
    <div className="preview" ref={top}>
      <form className="inline card" onSubmit={save}>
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
        <button className="primary" disabled={isBusy}>
          Save program
        </button>
        <ErrorText>{error}</ErrorText>
      </form>
      <ProgramWeeks program={program} week={week} onWeek={setWeek} maxes={maxes} />
    </div>
  )
}
