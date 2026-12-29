import type { Intensity, WeekSettings } from '../api.ts'
import { INTENSITY_NAMES } from '../lib/format.ts'

// Colored like the plates on the bar: green is lighter than blue, and blue than red.
const PLATES: Record<Intensity, string[]> = {
  light: ['green'],
  light_plus: ['green', 'green'],
  moderate: ['blue'],
  moderate_plus: ['blue', 'blue'],
  heavy: ['red'],
  heavy_plus: ['red', 'red'],
  max: ['red', 'red', 'red'],
}

export function Plates({ intensity }: { intensity: Intensity }) {
  return (
    <span className="plates" aria-hidden="true">
      {(PLATES[intensity] ?? []).map((color, index) => (
        <span key={index} className={`plate ${color}`} />
      ))}
    </span>
  )
}

export function IntensityLabel({ intensity, volume }: WeekSettings) {
  return (
    <span className="intensity">
      <Plates intensity={intensity} />
      {INTENSITY_NAMES[intensity] ?? intensity}, {volume} volume
    </span>
  )
}
