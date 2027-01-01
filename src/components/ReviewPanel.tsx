import { useId, useState } from 'react'
import type { ProgramGoal, ProgramReview, ReviewComment } from '../api.ts'
import { EVIDENCE_TEXTS } from '../lib/evidence.ts'
import {
  PROGRAM_GOALS,
  PROGRAM_GOAL_NAMES,
  keepGoal,
  keptGoal,
  sortComments,
} from '../lib/review.ts'
import { useLoad } from '../lib/useLoad.ts'
import { Loading } from './Status.tsx'

interface Props {
  /** The program or draft that the chosen goal is remembered for. */
  program: string
  /** Changes whenever the design does. */
  designKey: string
  load: (goal?: ProgramGoal) => Promise<ProgramReview>
}

/** What fits a program's goal and what to question. It has no score, on purpose. */
export function ReviewPanel({ program, designKey, load }: Props) {
  const goalId = useId()
  const [goal, setGoal] = useState(() => keptGoal(program))
  const { data, error } = useLoad(`${goal} ${designKey}`, () => load(goal))
  // The last review stays while a new one is loading.
  const [last, setLast] = useState<ProgramReview>()
  if (data && data !== last) setLast(data)
  const review = data ?? last
  if (error || !review) return <Loading error={error} />

  const { questions, fits } = sortComments(review.comments)

  function choose(goal?: ProgramGoal) {
    setGoal(goal)
    keepGoal(program, goal)
  }

  return (
    <div className="card review">
      <div className="review-goal">
        <label htmlFor={goalId}>Review it for</label>
        <select
          id={goalId}
          value={goal ?? ''}
          onChange={({ target }) => choose(PROGRAM_GOALS.find((goal) => goal === target.value))}
        >
          <option value="">
            {PROGRAM_GOAL_NAMES[review.suggested_goal]} (guessed from the sets)
          </option>
          {PROGRAM_GOALS.map((goal) => (
            <option key={goal} value={goal}>
              {PROGRAM_GOAL_NAMES[goal]}
            </option>
          ))}
        </select>
      </div>

      <section>
        <h3>Worth a question</h3>
        {questions.length > 0 ? (
          <>
            <p className="muted">These aren&rsquo;t errors. You may have good reasons for them.</p>
            <ul>
              {questions.map((comment) => (
                <li key={comment.title}>
                  <h4>{comment.title}</h4>
                  <CommentText comment={comment} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="muted">Nothing stood out in what the app checks.</p>
        )}
      </section>

      {fits.length > 0 && (
        <section>
          <h3>What fits</h3>
          <ul>
            {fits.map((comment) => (
              <li key={comment.title}>
                <details>
                  <summary>{comment.title}</summary>
                  <CommentText comment={comment} />
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      {review.not_reviewed.length > 0 && (
        <p className="muted">
          Not reviewed, because they aren&rsquo;t in the exercise list:{' '}
          {review.not_reviewed.join(', ')}.
        </p>
      )}
      {review.without_muscles.length > 0 && (
        <p className="muted">
          Missing from the numbers for muscles, because they have none in the exercise list:{' '}
          {review.without_muscles.join(', ')}.
        </p>
      )}
      <p className="muted">
        This looks only at the plan, not at your logs, experience or recovery. Light weeks are left
        out, except when counting the weeks between them.
      </p>
    </div>
  )
}

function CommentText({ comment: { text, basis, sources } }: { comment: ReviewComment }) {
  return (
    <div className={`aim ${basis}`}>
      <p>{text}</p>
      <p className="basis">
        <strong>{EVIDENCE_TEXTS[basis]}</strong>
        {sources.map(({ title, url }) => (
          <a key={url} href={url}>
            {title}
          </a>
        ))}
      </p>
    </div>
  )
}
