import type { LiftBenchmark, OneRepMax, OneRepMaxTest } from '../api.ts'
import { deleteMaxTest, setOneRepMax } from '../api.ts'
import { showDate } from '../lib/format.ts'
import { changeText, comparisonText } from '../lib/maxes.ts'
import { findMax } from '../lib/oneRepMax.ts'
import { useAction } from '../lib/useAction.ts'
import { MaxChart } from './MaxChart.tsx'
import { ErrorText } from './Status.tsx'

interface Props {
  lift: LiftBenchmark
  /** The 1RMs that plans use. */
  maxes: OneRepMax[]
  onChanged: () => Promise<void>
}

/** The tested 1RMs of one lift. */
export function LiftTests({ lift, maxes, onChanged }: Props) {
  const { exercise, tests, accuracy } = lift
  const { isBusy, error, run } = useAction()
  const latest = tests[tests.length - 1]
  const planMax = findMax(maxes, exercise)

  function confirmRemove(test: OneRepMaxTest) {
    const text = `${test.weight_kg} kg ${exercise} from ${showDate(test.performed_on)}`
    if (!confirm(`Delete ${text}? This can't be undone.`)) return
    run(async () => {
      await deleteMaxTest(test.id)
      await onChanged()
    })
  }

  function changePlanMax() {
    run(async () => {
      await setOneRepMax(exercise, latest.weight_kg)
      await onChanged()
    })
  }

  return (
    <article className="card lift">
      <header>
        <h3>{exercise}</h3>
        <strong>{latest.weight_kg} kg</strong>
      </header>
      <p>{changeText(tests)}</p>
      {accuracy && accuracy.tests > 1 && (
        <p>
          The estimates were {accuracy.average_error_percent}% off on average, in {accuracy.tests}{' '}
          tests.
        </p>
      )}
      {tests.length > 1 && <MaxChart tests={tests} />}
      <ul className="logs">
        {tests.toReversed().map((test) => (
          <li key={test.id}>
            <div>
              <strong>{test.weight_kg} kg</strong>
              <span>{comparisonText(test)}</span>
              <span className="muted">{showDate(test.performed_on)}</span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              aria-label={`Delete the ${exercise} test from ${showDate(test.performed_on)}`}
              onClick={() => confirmRemove(test)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
      <div className="plan-max">
        <span className="muted">
          {planMax === undefined
            ? 'Plans have no 1RM for it.'
            : `Plans use ${planMax} kg${planMax === latest.weight_kg ? ', your latest test' : ''}.`}
        </span>
        {planMax !== latest.weight_kg && (
          <button type="button" disabled={isBusy} onClick={changePlanMax}>
            Use {latest.weight_kg} kg
          </button>
        )}
      </div>
      <ErrorText>{error}</ErrorText>
    </article>
  )
}
