import type { Muscle, Muscles } from '../api.ts'
import { MUSCLES, MUSCLE_NAMES } from '../lib/coverage.ts'

type Role = 'direct' | 'indirect' | ''

interface Props {
  muscles: Muscles
  onChange: (muscles: Muscles) => void
}

/** Chooses what an exercise trains directly and what only assists. */
export function MusclePicker({ muscles, onChange }: Props) {
  const role = (muscle: Muscle): Role =>
    muscles.direct_muscles.includes(muscle)
      ? 'direct'
      : muscles.indirect_muscles.includes(muscle)
        ? 'indirect'
        : ''

  function change(muscle: Muscle, role: Role) {
    const without = (list: Muscle[]) => list.filter((other) => other !== muscle)
    const direct = without(muscles.direct_muscles)
    const indirect = without(muscles.indirect_muscles)
    onChange({
      direct_muscles: role === 'direct' ? [...direct, muscle] : direct,
      indirect_muscles: role === 'indirect' ? [...indirect, muscle] : indirect,
    })
  }

  return (
    <fieldset>
      <legend>Muscles, for showing what a program trains</legend>
      <div className="fields">
        {MUSCLES.map((muscle) => (
          <label key={muscle}>
            {MUSCLE_NAMES[muscle]}
            <select
              value={role(muscle)}
              onChange={({ target }) => change(muscle, target.value as Role)}
            >
              <option value="">Not trained</option>
              <option value="direct">Direct</option>
              <option value="indirect">Assists</option>
            </select>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
