import type { Accuracy } from '../api.ts'
import { getBenchmarks, listOneRepMaxes } from '../api.ts'
import { LiftRatios } from '../components/LiftRatios.tsx'
import { LiftTests } from '../components/LiftTests.tsx'
import { MaxTestForm } from '../components/MaxTestForm.tsx'
import { Loading } from '../components/Status.tsx'
import { TEST_VARIATION, accuracyTexts } from '../lib/maxes.ts'
import { useLoad } from '../lib/useLoad.ts'

async function loadMaxes() {
  const [benchmarks, maxes] = await Promise.all([getBenchmarks(), listOneRepMaxes()])
  return { benchmarks, maxes }
}

export function MaxesPage() {
  const { data, error, update } = useLoad('maxes', loadMaxes)
  if (!data) {
    return (
      <>
        <h1>Tested maxes</h1>
        <Loading error={error} />
      </>
    )
  }

  // One test can change the averages and the ratios too.
  async function reload() {
    const fresh = await loadMaxes()
    update(() => fresh)
  }

  const { benchmarks, maxes } = data
  return (
    <>
      <h1>Tested maxes</h1>
      <div className="maxes-top">
        <MaxTestForm onLogged={reload} />
        <EstimateAccuracy accuracy={benchmarks.accuracy} />
      </div>
      {benchmarks.lifts.length > 0 && (
        <>
          <h2>Your lifts</h2>
          <div className="lifts tested">
            {benchmarks.lifts.map((lift) => (
              <LiftTests key={lift.exercise} lift={lift} maxes={maxes} onChanged={reload} />
            ))}
          </div>
        </>
      )}
      <LiftRatios ratios={benchmarks.ratios} />
    </>
  )
}

function EstimateAccuracy({ accuracy }: { accuracy: Accuracy | null }) {
  const { title, detail } = accuracyTexts(accuracy)
  return (
    <section className="card">
      <h2>How good the estimates are</h2>
      <p>
        <strong>{title}</strong>
      </p>
      <p>{detail}</p>
      <p className="muted">
        Each test is compared with the estimate from the top sets before that day. Even tested 1RMs{' '}
        <a href="https://pubmed.ncbi.nlm.nih.gov/32681399/" target="_blank" rel="noreferrer">
          vary by about {TEST_VARIATION}%
        </a>{' '}
        from one time to the next, so a perfect estimate would still miss by a few percent. After
        easier weeks, a test can also be higher because you are rested.
      </p>
    </section>
  )
}
