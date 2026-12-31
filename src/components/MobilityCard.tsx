import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Day, Drill, MobilityLog } from '../api.ts'
import { deleteMobility, listMobility, logMobility } from '../api.ts'
import { parseNumber } from '../lib/format.ts'
import { doseText, drillMinutes } from '../lib/mobility.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'
import { ErrorText } from './Status.tsx'
import { Stepper } from './Stepper.tsx'

interface Props {
  programId: number
  week: number
  day: Day
  date: string
  drills: Drill[]
  /** Those of this workout. */
  logs: MobilityLog[]
  /** Gets the new logs of this workout. */
  onChange: (logs: MobilityLog[]) => void
}

/** The mobility drills after a workout, which are ticked off one by one. */
export function MobilityCard({ drills, logs, onChange, ...place }: Props) {
  return (
    <article className="card mobility">
      <h2>Mobility</h2>
      <p className="muted">
        About {drillMinutes(drills)} minutes, after your lifts. Go for a strong stretch, not pain.
      </p>
      {drills.map((drill) => {
        const others = logs.filter((log) => log.position !== drill.position)
        return (
          <DrillForm
            key={drill.position}
            {...place}
            drill={drill}
            log={logs.find((log) => log.position === drill.position)}
            onLog={(log) => onChange(log ? [...others, log] : others)}
          />
        )
      })}
    </article>
  )
}

interface DrillProps extends Omit<Props, 'drills' | 'logs' | 'onChange'> {
  drill: Drill
  log?: MobilityLog
  onLog: (log?: MobilityLog) => void
}

function DrillForm({ programId, week, day, date, drill, log, onLog }: DrillProps) {
  const isLoaded = drill.step === 'loaded'
  const [sets, setSets] = useState(log?.sets_done ?? drill.sets)
  const [typedWeight, setTypedWeight] = useState(
    log?.weight_kg ? `${log.weight_kg}` : undefined,
  )
  // The weight starts at the last one that was used for this drill.
  const { data: earlier } = useLoad(drill.position, async () =>
    isLoaded ? listMobility(drill.position) : [],
  )
  const last = earlier?.find((other) => other.name === drill.name)?.weight_kg
  const weight = typedWeight ?? `${last ?? ''}`
  const { isBusy, error, setError, run } = useAction()

  function save(event: FormEvent) {
    event.preventDefault()
    const weight_kg = isLoaded ? parseNumber(weight) : undefined
    if (isLoaded && !weight_kg) return setError('Give the weight as a number, such as 12.5.')
    run(async () =>
      onLog(
        await logMobility(programId, {
          week,
          day,
          position: drill.position,
          performed_on: date,
          sets_done: sets,
          weight_kg,
        }),
      ),
    )
  }

  function undo(log: MobilityLog) {
    run(async () => {
      await deleteMobility(log.id)
      onLog(undefined)
    })
  }

  return (
    <section aria-label={drill.name}>
      <h3>{drill.name}</h3>
      <p>
        <strong>{doseText(drill.sets, drill)}</strong> <span className="muted">{drill.cue}</span>
      </p>
      {log ? (
        <p className="done">
          <span>
            {doseText(log.sets_done, drill)}
            {log.weight_kg !== null && ` with ${log.weight_kg} kg`}
          </span>
          <button type="button" disabled={isBusy} onClick={() => undo(log)}>
            Undo
          </button>
        </p>
      ) : (
        <form className="drill-form" onSubmit={save}>
          {isLoaded && (
            <label>
              Weight, kg
              <input
                type="text"
                inputMode="decimal"
                autoComplete="off"
                required
                value={weight}
                onChange={(event) => setTypedWeight(event.target.value)}
              />
            </label>
          )}
          <Stepper noun="set" value={sets} min={1} onChange={setSets} />
          <button className="primary" disabled={isBusy}>
            Done
          </button>
        </form>
      )}
      <ErrorText>{error}</ErrorText>
    </section>
  )
}
