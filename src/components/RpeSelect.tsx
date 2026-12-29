import { plural } from '../lib/format.ts'

interface Props {
  label: string
  value: string
  required?: boolean
  onChange: (value: string) => void
}

// From 10 down to 1 in half steps.
const OPTIONS = Array.from({ length: 19 }, (_, index) => 10 - index / 2)

function meaning(rpe: number): string {
  if (rpe === 10) return 'no reps left'
  return Number.isInteger(rpe) ? `${plural(10 - rpe, 'rep')} left` : ''
}

export function RpeSelect({ label, value, required, onChange }: Props) {
  return (
    <label>
      {label}
      <select value={value} required={required} onChange={(event) => onChange(event.target.value)}>
        <option value="">{required ? 'Choose' : 'Not given'}</option>
        {OPTIONS.map((rpe) => (
          <option key={rpe} value={rpe}>
            {rpe}
            {meaning(rpe) && ` (${meaning(rpe)})`}
          </option>
        ))}
      </select>
    </label>
  )
}
