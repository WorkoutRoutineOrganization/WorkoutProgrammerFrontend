interface Props {
  /** The weeks in the program. */
  weekCount: number
  /** Counted from 1, or `undefined` for all of them. */
  week?: number
  onWeek: (week?: number) => void
  allWeeks: string
  isDone?: boolean
  /** Left out when there are no logs to choose. */
  onDone?: (isDone: boolean) => void
}

/** Chooses between the plan and the logs, and which weeks to show. */
export function PlanFilters({ weekCount, week, onWeek, allWeeks, isDone, onDone }: Props) {
  return (
    <div className="coverage-filters">
      {onDone && (
        <div className="segments" role="group" aria-label="Planned or done">
          <button type="button" aria-pressed={!isDone} onClick={() => onDone(false)}>
            Planned
          </button>
          <button type="button" aria-pressed={isDone} onClick={() => onDone(true)}>
            Done
          </button>
        </div>
      )}
      {weekCount > 1 && (
        <select
          aria-label="Weeks to show"
          value={week ?? ''}
          onChange={({ target }) => onWeek(target.value === '' ? undefined : Number(target.value))}
        >
          <option value="">{allWeeks}</option>
          {Array.from({ length: weekCount }, (_, index) => (
            <option key={index} value={index + 1}>
              Week {index + 1}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}
