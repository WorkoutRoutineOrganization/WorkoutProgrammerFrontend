import type { Coverage, Muscle } from '../api.ts'
import type { ShownQuality } from '../lib/coverage.ts'
import { SHORT_MUSCLE_NAMES, ringStep, setsNumber } from '../lib/coverage.ts'

// Muscles that are often trained together are next to each other. A muscle between two
// without sets becomes a thin spike, which is easy to miss.
const AXES: Muscle[] = [
  'front_delts',
  'side_delts',
  'rear_delts',
  'upper_back',
  'lats',
  'biceps',
  'abs',
  'lower_back',
  'hamstrings',
  'glutes',
  'adductors',
  'quads',
  'calves',
  'triceps',
  'chest',
]

const RADIUS = 100
const RINGS = [1, 2, 3, 4]

/** A point on a muscle's axis. The first axis points up and the others follow clockwise. */
function point(index: number, distance: number) {
  const angle = (index / AXES.length) * 2 * Math.PI
  return { x: distance * Math.sin(angle), y: -distance * Math.cos(angle) }
}

const outline = (distance: (muscle: Muscle) => number) =>
  AXES.map((muscle, index) => {
    const { x, y } = point(index, distance(muscle))
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')

interface Props {
  shown: Coverage
  /** What was planned, to compare logged sets with. */
  plan?: Coverage
  quality: ShownQuality
  chosen?: Muscle
  onChoose: (muscle: Muscle) => void
}

/** The sets for each muscle, on axes that go around from the front delts. */
export function MuscleRadar({ shown, plan, quality, chosen, onChoose }: Props) {
  const sets = (coverage: Coverage) => AXES.map((muscle) => coverage.muscles[muscle][quality])
  // The scale fits the planned sets too, so that both shapes can be compared.
  const step = ringStep(Math.max(...sets(shown), ...(plan ? sets(plan) : [])), RINGS.length)
  const distance = (coverage: Coverage) => (muscle: Muscle) =>
    (coverage.muscles[muscle][quality] / (step * RINGS.length)) * RADIUS

  // The table below it has the same numbers as text.
  return (
    <svg className="radar" viewBox="-172 -126 344 248" aria-hidden="true">
      {RINGS.map((ring) => (
        <polygon
          key={ring}
          className="ring"
          points={outline(() => (ring / RINGS.length) * RADIUS)}
        />
      ))}
      {AXES.map((muscle, index) => (
        <line key={muscle} className="axis" x2={point(index, RADIUS).x} y2={point(index, RADIUS).y} />
      ))}
      {plan && <polygon className="plan" points={outline(distance(plan))} />}
      <polygon className="shape" points={outline(distance(shown))} />
      {RINGS.map((ring) => (
        <text key={ring} className="scale" x={3} y={-(ring / RINGS.length) * RADIUS + 3}>
          {setsNumber(ring * step)}
        </text>
      ))}
      {AXES.map((muscle, index) => {
        const dot = point(index, distance(shown)(muscle))
        const label = point(index, RADIUS + 9)
        const anchor = Math.abs(label.x) < 5 ? 'middle' : label.x > 0 ? 'start' : 'end'
        // The area around an axis, which is easier to hit than its dot.
        const from = point(index - 0.5, RADIUS + 22)
        const to = point(index + 0.5, RADIUS + 22)
        return (
          <g
            key={muscle}
            className={muscle === chosen ? 'chosen' : ''}
            onPointerEnter={() => onChoose(muscle)}
            onClick={() => onChoose(muscle)}
          >
            <path className="hit" d={`M0 0L${from.x} ${from.y}L${to.x} ${to.y}Z`} />
            <circle className="dot" cx={dot.x} cy={dot.y} r={muscle === chosen ? 5 : 3} />
            <text x={label.x} y={label.y + (index === 0 ? 0 : 4)} textAnchor={anchor}>
              {SHORT_MUSCLE_NAMES[muscle]}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
