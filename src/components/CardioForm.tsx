import { useState } from 'react'
import type { FormEvent } from 'react'
import type { CardioLog, Effort } from '../api.ts'
import { logCardio } from '../api.ts'
import { EFFORT_NAMES, knownActivities } from '../lib/cardio.ts'
import { parseNumber, sameName, today } from '../lib/format.ts'
import { useAction } from '../lib/useAction.ts'
import { ErrorText } from './Status.tsx'

/** Not a name that an activity can have. */
const OTHER = ''

interface Props {
  /** Newest first. */
  logs: CardioLog[]
  onLogged: (log: CardioLog) => void
}

/** Logs a cardio session. It starts out like the last one, so that a repeat takes one tap. */
export function CardioForm({ logs, onLogged }: Props) {
  const last = logs.at(0)
  const activities = knownActivities(logs)
  const [date, setDate] = useState(today)
  const [activity, setActivity] = useState(
    () =>
      activities.find((name) => last && sameName(name, last.activity)) ??
      activities[0],
  )
  const [otherActivity, setOtherActivity] = useState('')
  const [minutes, setMinutes] = useState(`${last?.minutes ?? 30}`)
  const [effort, setEffort] = useState<Effort>(last?.effort ?? 'easy')
  const [distance, setDistance] = useState('')
  const [heartRate, setHeartRate] = useState('')
  const [saved, setSaved] = useState('')
  const { isBusy, error, setError, run } = useAction()

  function submit(event: FormEvent) {
    event.preventDefault()
    setSaved('')
    const minutesDone = parseNumber(minutes)
    if (minutesDone === undefined || !Number.isInteger(minutesDone)) {
      return setError('Enter the minutes as a whole number.')
    }
    const distanceDone = distance.trim() === '' ? undefined : parseNumber(distance)
    if (distance.trim() !== '' && distanceDone === undefined) {
      return setError('Enter the distance as a number, such as 5.2.')
    }
    const rate = heartRate.trim() === '' ? undefined : parseNumber(heartRate)
    if (heartRate.trim() !== '' && (rate === undefined || !Number.isInteger(rate))) {
      return setError('Enter the heart rate as a whole number.')
    }
    run(async () => {
      const log = await logCardio({
        performed_on: date,
        activity: activity === OTHER ? otherActivity : activity,
        minutes: minutesDone,
        effort,
        distance_km: distanceDone,
        average_heart_rate: rate,
      })
      // A new activity is in the list from now on.
      if (activity === OTHER) {
        setActivity(knownActivities([...logs, log]).find((name) => sameName(name, log.activity))!)
        setOtherActivity('')
      }
      // These differ each time, unlike the rest.
      setDistance('')
      setHeartRate('')
      setSaved('Session saved')
      onLogged(log)
    })
  }

  return (
    <form className="card" onSubmit={submit}>
      <h2>Log a session</h2>
      <div className="fields">
        <label>
          Activity
          <select value={activity} onChange={(event) => setActivity(event.target.value)}>
            {activities.map((name) => (
              <option key={name}>{name}</option>
            ))}
            <option value={OTHER}>Another activity</option>
          </select>
        </label>
        {activity === OTHER && (
          <label>
            Name
            <input
              value={otherActivity}
              maxLength={100}
              required
              onChange={(event) => setOtherActivity(event.target.value)}
            />
          </label>
        )}
        <label>
          Minutes
          <input
            inputMode="numeric"
            value={minutes}
            required
            onChange={(event) => setMinutes(event.target.value)}
          />
        </label>
      </div>
      <fieldset>
        <legend>Effort</legend>
        <div className="segments">
          {(['easy', 'hard'] as const).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={effort === name}
              onClick={() => setEffort(name)}
            >
              {EFFORT_NAMES[name]}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="muted">
        {effort === 'easy'
          ? 'You breathe faster, but can still talk.'
          : 'You can only say a few words at a time.'}
      </p>
      <details>
        <summary>Date, distance and heart rate</summary>
        <div className="fields">
          <label>
            Date
            <input
              type="date"
              value={date}
              max={today()}
              required
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <label>
            Distance in km
            <input
              inputMode="decimal"
              value={distance}
              placeholder="Optional"
              onChange={(event) => setDistance(event.target.value)}
            />
          </label>
          <label>
            Average heart rate
            <input
              inputMode="numeric"
              value={heartRate}
              placeholder="Optional"
              onChange={(event) => setHeartRate(event.target.value)}
            />
          </label>
        </div>
      </details>
      <ErrorText>{error}</ErrorText>
      <div className="count">
        <button className="primary" disabled={isBusy}>
          Save session
        </button>
        <span role="status" className={saved && 'saved'}>
          {saved}
        </span>
      </div>
    </form>
  )
}
