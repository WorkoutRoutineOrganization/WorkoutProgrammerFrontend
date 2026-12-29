interface Props {
  label: string
  /** `undefined` leaves the choice to each week's settings. */
  value?: number
  min: number
  max: number
  text?: (value: number) => string
  onChange: (value?: number) => void
}

/** A choice between auto and the numbers from `min` to `max`. */
export function NumberSelect({ label, value, min, max, text = String, onChange }: Props) {
  const options = Array.from({ length: Math.max(max - min + 1, 0) }, (_, index) => min + index)
  // A choice made before the limits changed stays visible.
  if (value !== undefined && !options.includes(value)) options.push(value)
  return (
    <label>
      {label}
      <select
        value={value ?? ''}
        onChange={(event) =>
          onChange(event.target.value === '' ? undefined : Number(event.target.value))
        }
      >
        <option value="">Auto</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {text(option)}
          </option>
        ))}
      </select>
    </label>
  )
}
