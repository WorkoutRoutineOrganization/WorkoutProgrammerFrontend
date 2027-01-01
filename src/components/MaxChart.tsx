import { useState } from 'react'
import type { ComparedTest } from '../api.ts'
import { chartRange } from '../lib/emerging.ts'
import { showDate } from '../lib/format.ts'

const WIDTH = 320
const HEIGHT = 120
const LEFT = 34
const RIGHT = 12
const TOP = 10
const BOTTOM = 22

/** A lift's tested 1RMs by date, with the estimate from before each. */
export function MaxChart({ tests }: { tests: ComparedTest[] }) {
  const [chosen, setChosen] = useState<number>()
  const [low, high] = chartRange(
    tests.flatMap((test) =>
      test.estimate ? [test.weight_kg, test.estimate.weight_kg] : [test.weight_kg],
    ),
  )
  const times = tests.map((test) => Date.parse(test.performed_on))
  const [start, end] = [times[0], times[times.length - 1]]
  const x = (time: number) => LEFT + 8 + ((time - start) / (end - start)) * (WIDTH - LEFT - RIGHT - 16)
  const y = (value: number) => TOP + ((high - value) / (high - low)) * (HEIGHT - TOP - BOTTOM)
  const shown = tests.findIndex((test) => test.id === chosen)

  return (
    <>
      {/* The list below has the same numbers as text. */}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        onPointerLeave={() => setChosen(undefined)}
      >
        {[low, high].map((value) => (
          <g key={value}>
            <line className="grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 5} y={y(value) + 3} textAnchor="end">
              {Math.round(value)}
            </text>
          </g>
        ))}
        <text x={LEFT} y={HEIGHT - 7}>
          {showDate(tests[0].performed_on)}
        </text>
        <text x={WIDTH - RIGHT} y={HEIGHT - 7} textAnchor="end">
          {showDate(tests[tests.length - 1].performed_on)}
        </text>
        {shown >= 0 && (
          <line
            className="crosshair"
            x1={x(times[shown])}
            x2={x(times[shown])}
            y1={TOP}
            y2={HEIGHT - BOTTOM}
          />
        )}
        <polyline points={tests.map((test, i) => `${x(times[i])},${y(test.weight_kg)}`).join(' ')} />
        {tests.map((test, i) => (
          <g key={test.id}>
            <circle cx={x(times[i])} cy={y(test.weight_kg)} r={i === shown ? 5.5 : 4} />
            {test.estimate && (
              <circle
                className="estimated"
                cx={x(times[i])}
                cy={y(test.estimate.weight_kg)}
                r={i === shown ? 5.5 : 4}
              />
            )}
          </g>
        ))}
        {/* Each test is found from halfway to its neighbors, which is easier to hit. */}
        {tests.map((test, i) => {
          const from = i === 0 ? 0 : (x(times[i - 1]) + x(times[i])) / 2
          const to = i === tests.length - 1 ? WIDTH : (x(times[i]) + x(times[i + 1])) / 2
          return (
            <rect
              key={test.id}
              className="hit"
              x={from}
              width={to - from}
              height={HEIGHT}
              onPointerEnter={() => setChosen(test.id)}
              onClick={() => setChosen(test.id)}
            />
          )
        })}
      </svg>
      <p className="readout">
        {shown >= 0 ? (
          <>
            <strong>{tests[shown].weight_kg} kg</strong> tested
            {tests[shown].estimate && <>, {tests[shown].estimate.weight_kg} kg estimated</>},{' '}
            {showDate(tests[shown].performed_on)}
          </>
        ) : (
          <>
            <span className="key" /> Tested{' '}
            {tests.some((test) => test.estimate) && (
              <>
                <span className="key estimated" /> Estimated before the test
              </>
            )}
          </>
        )}
      </p>
    </>
  )
}
