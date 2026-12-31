import type { Day, RepRange, TopSetChoice } from '../api.ts'
import { withTopSetReps } from '../lib/draft.ts'
import { MAX_HEAVY_REPS, MIN_ENDURANCE_REPS, capitalize, plural } from '../lib/format.ts'
import { NumberSelect } from './NumberSelect.tsx'

const MAX_TOP_SET_REPS = 12
const MAX_BACKOFF_SETS = 10
const MAX_BACKOFF_DROP = 50

interface Props {
  day: Day
  topSet?: TopSetChoice
  /** Whether the day has strength endurance sets. A top set is then ignored. */
  isEndurance: boolean
  /** The exercise's suggested reps, if it is in the list. */
  range?: RepRange
  /** Also ends strength endurance. */
  onChange: (topSet?: TopSetChoice) => void
  onEndurance: () => void
}

/** The kind of sets on one day of an exercise, with the choices for a top set. */
export function DayTopSet(props: Props) {
  const { day, isEndurance, range, onChange, onEndurance } = props
  const topSet = isEndurance ? undefined : props.topSet
  const isVolume = (topSet?.reps ?? 0) > MAX_HEAVY_REPS
  const after = isVolume ? 'dropset' : 'backoff set'
  const allReps = Array.from({ length: MAX_TOP_SET_REPS }, (_, index) => index + 1)
  // The current choice stays in the list even if the exercise was changed since.
  const reps = allReps.filter(
    (reps) => !range || (reps >= range.min && reps <= range.max) || reps === topSet?.reps,
  )
  const heavy = reps.filter((reps) => reps <= MAX_HEAVY_REPS)
  const volume = reps.filter((reps) => reps > MAX_HEAVY_REPS)
  const isAuto = topSet !== undefined && topSet.reps === undefined

  return (
    <fieldset className="day-top-set">
      <legend>{capitalize(day)}</legend>
      <label>
        Sets
        <select
          value={isEndurance ? 'endurance' : topSet ? (topSet.reps ?? 'auto') : ''}
          onChange={({ target: { value } }) =>
            value === 'endurance'
              ? onEndurance()
              : onChange(
                  value === ''
                    ? undefined
                    : withTopSetReps(topSet ?? {}, value === 'auto' ? undefined : Number(value)),
                )
          }
        >
          <option value="">No top set</option>
          {(isEndurance || !range || range.max >= MIN_ENDURANCE_REPS) && (
            <option value="endurance">Strength endurance ({MIN_ENDURANCE_REPS}+)</option>
          )}
          {(heavy.length > 0 || isAuto) && <option value="auto">Auto top set, from the week</option>}
          {heavy.length > 0 && (
            <optgroup label="Top set and backoff sets">
              {heavy.map((reps) => (
                <option key={reps} value={reps}>
                  Top set of {reps}
                </option>
              ))}
            </optgroup>
          )}
          {volume.length > 0 && (
            <optgroup label="Volume topset and dropsets">
              {volume.map((reps) => (
                <option key={reps} value={reps}>
                  Volume topset of {reps}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </label>
      {topSet && (
        <NumberSelect
          label={capitalize(`${after}s`)}
          value={topSet.backoff_sets}
          min={1}
          max={MAX_BACKOFF_SETS}
          onChange={(backoff_sets) => onChange({ ...topSet, backoff_sets })}
        />
      )}
      {topSet && !isVolume && (
        <>
          <NumberSelect
            label="Reps in each"
            value={topSet.backoff_reps}
            min={range?.min ?? 1}
            max={Math.min(range?.max ?? MAX_TOP_SET_REPS, MAX_TOP_SET_REPS)}
            text={(reps) => plural(reps, 'rep')}
            onChange={(backoff_reps) => onChange({ ...topSet, backoff_reps })}
          />
          <NumberSelect
            label="Lighter than top set"
            value={topSet.backoff_drop_percent}
            min={0}
            max={MAX_BACKOFF_DROP}
            text={(drop) => (drop === 0 ? 'Same weight' : `${drop}%`)}
            onChange={(backoff_drop_percent) => onChange({ ...topSet, backoff_drop_percent })}
          />
        </>
      )}
    </fieldset>
  )
}
