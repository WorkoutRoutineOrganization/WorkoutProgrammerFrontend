import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import type { Intensity, Method, Program, ProgramSettings, Volume, WeekSettings } from '../api.ts'
import { addWeek, createProgram, saveProgram } from '../api.ts'
import type { Draft } from '../lib/draft.ts'
import { FOLLOWED_INTENSITIES, newExercise, toSettings, withMethod } from '../lib/draft.ts'
import { INTENSITY_NAMES, capitalize } from '../lib/format.ts'
import { trainingDays } from '../lib/mobility.ts'
import { forgetDraft, keepDraft, keptDraft } from '../lib/keptDraft.ts'
import { moveGoal } from '../lib/review.ts'
import { useAction } from '../lib/useAction.ts'
import { useOneRepMaxes } from '../lib/useOneRepMaxes.ts'
import { ExerciseEditor } from './ExerciseEditor.tsx'
import { Plates } from './IntensityLabel.tsx'
import { LiveCoverage } from './LiveCoverage.tsx'
import { MobilityEditor } from './MobilityEditor.tsx'
import { ProgramWeeks } from './ProgramWeeks.tsx'
import { ErrorText } from './Status.tsx'

const MAX_WEEKS = 52

// Max weeks aren't planned by hand. The app may add them later, to test a 1RM.
const INTENSITIES = (Object.keys(INTENSITY_NAMES) as Intensity[]).filter(
  (intensity) => intensity !== 'max',
)
const VOLUMES: Volume[] = ['low', 'medium', 'high']

const METHODS: { value: Method; name: string; text: string }[] = [
  {
    value: 'planned_weeks',
    name: 'Planned weeks',
    text: 'You choose the intensity and volume of every week in advance.',
  },
  {
    value: 'emerging_strategies',
    name: 'Emerging strategies',
    text: 'You repeat one week until your lifts stop going up. Then come easier weeks and a changed week. The app suggests when, and you decide.',
  },
]

/** Where a new block goes. */
export interface BlockPlace {
  programId: number
  /** The number of the new block. */
  number: number
  /** How many weeks the program has before it. */
  weekCount: number
}

interface FormProps {
  /** Tells unfinished drafts apart. */
  draftKey: string
  start: Draft
  notes: string[]
  /** The program that gets a new block, instead of making a new program. */
  block?: BlockPlace
}

/** The form for a new program, or for the next block of one. */
export function ProgramForm({ draftKey, start, notes, block }: FormProps) {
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

  const { method, exercises } = draft
  const isEmerging = method === 'emerging_strategies'
  const weeks = isEmerging ? draft.weeks.slice(0, 1) : draft.weeks

  const changeWeek = (index: number, week: WeekSettings) =>
    change({ ...draft, weeks: draft.weeks.with(index, week) })

  function moveUp(index: number) {
    const moved = exercises.with(index - 1, exercises[index]).with(index, exercises[index - 1])
    change({ ...draft, exercises: moved })
  }

  function create(event: FormEvent) {
    event.preventDefault()
    const settings = toSettings(draft)
    run(async () => {
      const program = await createProgram(settings)
      // The API doesn't know yet which block this is.
      if (block) program.weeks[0].block = { number: block.number, phase: 'development' }
      setPreview({ program, settings })
    })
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
          {!block && (
            <>
              <h2>How weeks are decided</h2>
              <div className="methods" role="radiogroup" aria-label="How weeks are decided">
                {METHODS.map(({ value, name, text }) => (
                  <label key={value} className="card">
                    <input
                      type="radio"
                      name="method"
                      checked={method === value}
                      onChange={() => change(withMethod(draft, value))}
                    />
                    <span>
                      <strong>{name}</strong>
                      {text}
                    </span>
                  </label>
                ))}
              </div>
            </>
          )}

          <h2>{isEmerging ? 'The week to repeat' : 'Weeks'}</h2>
          <ol className="week-settings">
            {weeks.map((week, index) => (
              <li key={index} className="card">
                <span className="number">
                  {isEmerging ? 'Each week' : `Week ${index + 1}`}{' '}
                  <Plates intensity={week.intensity} />
                </span>
                <select
                  aria-label={`Week ${index + 1} intensity`}
                  value={week.intensity}
                  onChange={({ target }) =>
                    changeWeek(index, { ...week, intensity: target.value as Intensity })
                  }
                >
                  {(isEmerging ? FOLLOWED_INTENSITIES : INTENSITIES).map((intensity) => (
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
                {!isEmerging && (
                  <button
                    type="button"
                    aria-label={`Remove week ${index + 1}`}
                    disabled={weeks.length === 1}
                    onClick={() => change({ ...draft, weeks: weeks.toSpliced(index, 1) })}
                  >
                    ×
                  </button>
                )}
              </li>
            ))}
          </ol>
          {!isEmerging && (
            <button
              type="button"
              disabled={weeks.length === MAX_WEEKS}
              onClick={() => change({ ...draft, weeks: [...weeks, weeks[weeks.length - 1]] })}
            >
              Add week
            </button>
          )}

          <h2>Exercises for every week</h2>
          <p className="muted">
            On auto, each week&rsquo;s intensity and volume choose.{' '}
            {isEmerging
              ? 'Give the lifts you want to follow a top set on at least one day. Your 1RM is estimated from those.'
              : 'Light weeks never have a top set.'}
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

          <h2>Mobility (optional)</h2>
          <p className="muted">
            Pick one to three positions that limit your lifts. They are the same every week.
          </p>
          <MobilityEditor
            mobility={draft.mobility}
            trainingDays={trainingDays(exercises)}
            onChange={(mobility) => change({ ...draft, mobility })}
          />

          <div className="buttons end">
            <button className="primary">{block ? 'Preview block' : 'Preview program'}</button>
            <button type="button" onClick={() => change(start)}>
              Start over
            </button>
          </div>
        </fieldset>
      </form>
      <ErrorText>{error}</ErrorText>
      <LiveCoverage key={draftKey} settings={toSettings(draft)} draft={`draft:${draftKey}`} />
      {preview && <Preview {...preview} block={block} onSaved={(id) => {
            forgetDraft(draftKey)
            moveGoal(`draft:${draftKey}`, `${id}`)
          }} />}
    </>
  )
}

interface PreviewProps {
  program: Program
  settings: ProgramSettings
  block?: BlockPlace
  onSaved: (id: number) => void
}

function Preview({ program, settings, block, onSaved }: PreviewProps) {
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
      const saved = block
        ? await addWeek(block.programId, block.weekCount, { next: 'new_block', settings })
        : await saveProgram(name, settings)
      onSaved(saved.id)
      navigate(`/programs/${saved.id}`)
    })
  }

  return (
    <div className="preview" ref={top}>
      <form className="inline card" onSubmit={save}>
        {!block && (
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
        )}
        <button className="primary" disabled={isBusy}>
          {block ? `Start block ${block.number}` : 'Save program'}
        </button>
        <ErrorText>{error}</ErrorText>
      </form>
      <ProgramWeeks program={program} week={week} onWeek={setWeek} maxes={maxes} />
    </div>
  )
}
