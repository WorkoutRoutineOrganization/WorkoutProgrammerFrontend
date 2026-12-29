interface Props {
  /** What is counted, such as `dropset`. */
  noun: string
  value: number
  min: number
  onChange: (value: number) => void
}

/** The most sets that the API accepts at once. */
const MAX = 100

/** A number with a button to take one off and one to add one. */
export function Stepper({ noun, value, min, onChange }: Props) {
  return (
    <div className="stepper" role="group" aria-label={`${noun}s done`}>
      <button
        type="button"
        aria-label={`One ${noun} fewer`}
        disabled={value <= min}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <output>{value}</output>
      <button
        type="button"
        aria-label={`One more ${noun}`}
        disabled={value >= MAX}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  )
}
