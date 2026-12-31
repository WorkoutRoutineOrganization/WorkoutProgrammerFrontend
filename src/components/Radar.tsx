import { ringStep, setsNumber } from '../lib/coverage.ts'

const RADIUS = 100
const RINGS = [1, 2, 3, 4]

interface Props<K extends string> {
  /** The names around the chart, clockwise from the top. */
  names: [K, string][]
  /** Weekly sets, or minutes of mobility. */
  values: Record<K, number>
  /** What was planned, to compare with what was logged. */
  plan?: Record<K, number>
  chosen?: K
  onChoose: (key: K) => void
}

/** Values on axes that go around from the top, such as the sets for each muscle. */
export function Radar<K extends string>({ names, values, plan, chosen, onChoose }: Props<K>) {
  /** A point on an axis. */
  function point(index: number, distance: number) {
    const angle = (index / names.length) * 2 * Math.PI
    return { x: distance * Math.sin(angle), y: -distance * Math.cos(angle) }
  }
  const outline = (distance: (key: K) => number) =>
    names
      .map(([key], index) => {
        const { x, y } = point(index, distance(key))
        return `${x.toFixed(1)},${y.toFixed(1)}`
      })
      .join(' ')

  // The scale fits the planned values too, so that both shapes can be compared.
  const highest = Math.max(...names.map(([key]) => Math.max(values[key], plan?.[key] ?? 0)))
  const step = ringStep(highest, RINGS.length)
  const distance = (values: Record<K, number>) => (key: K) =>
    (values[key] / (step * RINGS.length)) * RADIUS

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
      {names.map(([key], index) => (
        <line key={key} className="axis" x2={point(index, RADIUS).x} y2={point(index, RADIUS).y} />
      ))}
      {plan && <polygon className="plan" points={outline(distance(plan))} />}
      <polygon className="shape" points={outline(distance(values))} />
      {RINGS.map((ring) => (
        <text key={ring} className="scale" x={3} y={-(ring / RINGS.length) * RADIUS + 3}>
          {setsNumber(ring * step)}
        </text>
      ))}
      {names.map(([key, name], index) => {
        const dot = point(index, distance(values)(key))
        const label = point(index, RADIUS + 9)
        const anchor = Math.abs(label.x) < 5 ? 'middle' : label.x > 0 ? 'start' : 'end'
        // The area around an axis, which is easier to hit than its dot.
        const from = point(index - 0.5, RADIUS + 22)
        const to = point(index + 0.5, RADIUS + 22)
        return (
          <g
            key={key}
            className={key === chosen ? 'chosen' : ''}
            onPointerEnter={() => onChoose(key)}
            onClick={() => onChoose(key)}
          >
            <path className="hit" d={`M0 0L${from.x} ${from.y}L${to.x} ${to.y}Z`} />
            <circle className="dot" cx={dot.x} cy={dot.y} r={key === chosen ? 5 : 3} />
            <text x={label.x} y={label.y + (index === 0 ? 0 : 4)} textAnchor={anchor}>
              {name}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
