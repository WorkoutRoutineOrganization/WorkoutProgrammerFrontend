import type { Day, MobilityPlan, Position, Step } from '../api.ts'
import { DAYS, listPositionDrills } from '../api.ts'
import { shortDay } from '../lib/format.ts'
import { POSITIONS, POSITION_NAMES, STEP_NAMES, doseText } from '../lib/mobility.ts'
import { useLoad } from '../lib/useLoad.ts'
import { ErrorText } from './Status.tsx'

/** The days that a new position starts with, at most. */
const START_DAYS = 3

interface Props {
  mobility: MobilityPlan[]
  /** The days with exercises. The others can't have mobility. */
  trainingDays: Day[]
  onChange: (mobility: MobilityPlan[]) => void
}

/** The mobility drills in the form for a new program. */
export function MobilityEditor({ mobility, trainingDays, onChange }: Props) {
  const { data: positions, error } = useLoad('drills', listPositionDrills)

  function toggle(position: Position) {
    if (mobility.some((plan) => plan.position === position)) {
      return onChange(mobility.filter((plan) => plan.position !== position))
    }
    const days = trainingDays.slice(0, START_DAYS)
    onChange([...mobility, { position, step: 'assisted', days }])
  }

  return (
    <>
      <div className="segments" role="group" aria-label="Mobility positions">
        {POSITIONS.map((position) => (
          <button
            key={position}
            type="button"
            aria-pressed={mobility.some((plan) => plan.position === position)}
            onClick={() => toggle(position)}
          >
            {POSITION_NAMES[position]}
          </button>
        ))}
      </div>
      <ErrorText>{error}</ErrorText>
      <div className="exercises">
        {mobility.map((plan, index) => {
          const { position, step, days } = plan
          const change = (changes: Partial<MobilityPlan>) =>
            onChange(mobility.with(index, { ...plan, ...changes }))
          const drill = positions
            ?.find((other) => other.position === position)
            ?.drills.find((drill) => drill.step === step)
          return (
            <article
              key={position}
              className="card"
              aria-label={`${POSITION_NAMES[position]} mobility`}
            >
              <label>
                {POSITION_NAMES[position]}
                <select
                  value={step}
                  onChange={({ target }) => change({ step: target.value as Step })}
                >
                  {Object.entries(STEP_NAMES).map(([step, name]) => (
                    <option key={step} value={step}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              {drill && (
                <p>
                  <strong>{drill.name}</strong>, {doseText(drill.sets, drill)}.{' '}
                  <span className="muted">{drill.cue}</span>
                </p>
              )}
              <fieldset className="days">
                <legend>Days, after the exercises</legend>
                {DAYS.map((day) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      disabled={!trainingDays.includes(day)}
                      checked={trainingDays.includes(day) && days.includes(day)}
                      onChange={() =>
                        change({
                          days: days.includes(day)
                            ? days.filter((other) => other !== day)
                            : [...days, day],
                        })
                      }
                    />
                    <span>{shortDay(day)}</span>
                  </label>
                ))}
              </fieldset>
              {trainingDays.length === 0 && (
                <p className="muted">Choose the days of your exercises first.</p>
              )}
            </article>
          )
        })}
      </div>
    </>
  )
}
