import { useEffect, useState } from 'react'
import type { ProgramSettings, WeeksCoverage } from '../api.ts'
import { coverProgram } from '../api.ts'
import { errorMessage } from '../lib/useLoad.ts'
import { onTrainingDays } from '../lib/mobility.ts'
import { CoveragePanel } from './CoveragePanel.tsx'
import { HeavinessPanel } from './HeavinessPanel.tsx'

/** What a program trains while it is being made, without the unfinished exercises. */
export function LiveCoverage({ settings }: { settings: ProgramSettings }) {
  const exercises = settings.exercises.filter(({ name, days }) => name.trim() && days.length > 0)
  const mobility = onTrainingDays(settings.mobility ?? [], exercises).filter(
    ({ days }) => days.length > 0,
  )
  const key = exercises.length > 0 ? JSON.stringify({ ...settings, exercises, mobility }) : undefined
  const [coverage, setCoverage] = useState<WeeksCoverage>()
  const [error, setError] = useState('')

  // The last diagrams stay while new ones are loading.
  useEffect(() => {
    if (key === undefined) return
    let isCurrent = true
    const timer = setTimeout(async () => {
      try {
        const loaded = await coverProgram(JSON.parse(key))
        if (!isCurrent) return
        setCoverage(loaded)
        setError('')
      } catch (error) {
        if (isCurrent) setError(errorMessage(error))
      }
    }, 300)
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [key])

  return (
    <section aria-label="What it trains so far">
      <h2>What it trains so far</h2>
      {key === undefined ? (
        <p className="muted">Add an exercise and its days to see the muscles it trains.</p>
      ) : error ? (
        <p className="muted">Can&rsquo;t be shown yet: {error}</p>
      ) : (
        coverage && (
          <>
            <CoveragePanel planned={coverage} />
            <h2>How heavy it is so far</h2>
            <HeavinessPanel planned={coverage.heaviness} />
          </>
        )
      )}
    </section>
  )
}
