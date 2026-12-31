import type { ReactNode } from 'react'

interface Column {
  /** A short number above the column, for programs with few weeks. */
  text: string
  /** The same in words. */
  label: string
  marks: ReactNode
}

interface Props {
  title: string
  /** One for each week. */
  columns: Column[]
  /** The chosen week, counted from 1. */
  week?: number
  /** Gets `undefined` when the chosen week is tapped again. */
  onWeek: (week?: number) => void
}

/** A small chart with a column for each week, which can be tapped to choose the week. */
export function WeekColumns({ title, columns, week, onWeek }: Props) {
  const hasNumbers = columns.length <= 8
  return (
    <div>
      <h4>{title}</h4>
      <div className="bars">
        {columns.map(({ text, label, marks }, index) => {
          const number = index + 1
          return (
            <button
              key={number}
              type="button"
              aria-pressed={number === week}
              aria-label={`Week ${number}: ${label}`}
              title={`Week ${number}: ${label}`}
              onClick={() => onWeek(number === week ? undefined : number)}
            >
              {hasNumbers && <span>{text}</span>}
              <span className="track">{marks}</span>
              {hasNumbers && <span className="muted">{number}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
