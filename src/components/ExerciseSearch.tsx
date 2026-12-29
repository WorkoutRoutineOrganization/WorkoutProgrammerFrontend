import { useEffect, useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Exercise } from '../api.ts'
import { searchExercises } from '../api.ts'
import { rangeText, sameName } from '../lib/format.ts'

interface Props {
  label: string
  value: string
  onChange: (name: string) => void
  /** Called when an exercise is picked from the suggestions. */
  onPick?: (name: string) => void
  /** Called with the listed exercise that has this name, or `null` if none has. */
  onMatch?: (exercise: Exercise | null) => void
}

/** A text field for an exercise name, with suggestions from the exercise list. */
export function ExerciseSearch({ label, value, onChange, onPick, onMatch }: Props) {
  const id = useId()
  const [matches, setMatches] = useState<Exercise[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [active, setActive] = useState(-1)

  // Searches once typing pauses.
  useEffect(() => {
    let isCurrent = true
    const timer = setTimeout(async () => {
      try {
        const found = await searchExercises(value)
        if (!isCurrent) return
        setMatches(found)
        setActive(-1)
        onMatch?.(found.find((exercise) => sameName(exercise.name, value)) ?? null)
      } catch {
        // Suggestions are optional. Sending the form reports a lost server.
      }
    }, 150)
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
    // Only typing starts a search, not a new `onMatch`.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  function pick(exercise: Exercise) {
    onChange(exercise.name)
    onPick?.(exercise.name)
    setIsOpen(false)
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'Escape') setIsOpen(false)
    if (event.key === 'Enter' && isOpen && matches[active]) {
      event.preventDefault()
      pick(matches[active])
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIsOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((active + step + matches.length) % (matches.length || 1))
    }
  }

  const showMatches = isOpen && matches.length > 0
  return (
    <div className="search">
      <label htmlFor={`${id}-input`}>{label}</label>
      <input
        id={`${id}-input`}
        type="text"
        role="combobox"
        aria-expanded={showMatches}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={showMatches && active >= 0 ? `${id}-${active}` : undefined}
        autoComplete="off"
        maxLength={100}
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
          setIsOpen(true)
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onKeyDown={handleKey}
      />
      {showMatches && (
        <ul id={`${id}-list`} role="listbox" aria-label="Suggestions">
          {matches.map((exercise, index) => (
            <li
              key={exercise.name}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              // Keeps the field focused, so that the list is still there for the click.
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => pick(exercise)}
            >
              {exercise.name}
              <span className="muted">{rangeText(exercise.rep_range)} reps</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
