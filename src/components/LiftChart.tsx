import { useState } from 'react'
import type { LiftProgress, Week } from '../api.ts'
import { STATE_TEXTS, byBlock, chartRange } from '../lib/emerging.ts'

const WIDTH = 320
const HEIGHT = 120
const LEFT = 34
const RIGHT = 12
const TOP = 10
const BOTTOM = 22

const SYMBOLS = { too_early: '…', progressing: '↗', stalled: '■' }

interface Props {
  lift: LiftProgress
  /** Every week of the program, which are the chart's columns. */
  weeks: Week[]
}

/** A lift's estimated 1RM in each week. Easier weeks have none, and are shaded. */
export function LiftChart({ lift, weeks }: Props) {
  const [chosen, setChosen] = useState<number>()
  const values = lift.weeks.map((week) => week.estimated_one_rep_max_kg)
  const [low, high] = chartRange(values)
  const column = (WIDTH - LEFT - RIGHT) / weeks.length
  const x = (week: number) => LEFT + (week - 0.5) * column
  const y = (value: number) => TOP + ((high - value) / (high - low)) * (HEIGHT - TOP - BOTTOM)

  const latest = lift.weeks[lift.weeks.length - 1]
  const shown = lift.weeks.find(({ week }) => week === chosen) ?? latest
  // Few enough week numbers to fit.
  const step = Math.ceil(weeks.length / 12)

  return (
    <article className="card lift">
      <header>
        <h3>{lift.exercise}</h3>
        {lift.state && (
          <span className={`state ${lift.state}`}>
            <span aria-hidden="true">{SYMBOLS[lift.state]}</span> {STATE_TEXTS[lift.state]}
          </span>
        )}
      </header>
      <p>
        <strong>About {shown.estimated_one_rep_max_kg} kg</strong> in week {shown.week}
      </p>
      {/* The table below the charts has the same numbers as text. */}
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        aria-hidden="true"
        onPointerLeave={() => setChosen(undefined)}
      >
        {weeks.map(({ block }, index) =>
          block?.phase === 'easier' ? (
            <rect
              key={index}
              className="easier"
              x={LEFT + index * column}
              y={TOP}
              width={column}
              height={HEIGHT - TOP - BOTTOM}
            />
          ) : null,
        )}
        {[low, high].map((value) => (
          <g key={value}>
            <line className="grid" x1={LEFT} x2={WIDTH - RIGHT} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 5} y={y(value) + 3} textAnchor="end">
              {Math.round(value)}
            </text>
          </g>
        ))}
        {weeks.map((_, index) =>
          index % step === 0 ? (
            <text key={index} x={x(index + 1)} y={HEIGHT - 7} textAnchor="middle">
              {index + 1}
            </text>
          ) : null,
        )}
        {byBlock(lift.weeks).map((block) => (
          <polyline
            key={block[0].week}
            points={block
              .map(
                ({ week, estimated_one_rep_max_kg }) => `${x(week)},${y(estimated_one_rep_max_kg)}`,
              )
              .join(' ')}
          />
        ))}
        {lift.weeks.map((week) => (
          <circle
            key={week.week}
            cx={x(week.week)}
            cy={y(week.estimated_one_rep_max_kg)}
            r={week === shown ? 5.5 : 4}
          />
        ))}
        {/* Easier to hit than the dots. */}
        {lift.weeks.map(({ week }) => (
          <rect
            key={week}
            className="hit"
            x={x(week) - column / 2}
            width={column}
            height={HEIGHT}
            onPointerEnter={() => setChosen(week)}
            onClick={() => setChosen(week)}
          />
        ))}
      </svg>
    </article>
  )
}
