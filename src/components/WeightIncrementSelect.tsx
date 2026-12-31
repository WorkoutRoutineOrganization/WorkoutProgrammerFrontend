import { useContext } from 'react'
import { changeSettings } from '../api.ts'
import { useAction } from '../lib/useAction.ts'
import { SettingsContext, WEIGHT_INCREMENTS } from '../lib/weightIncrement.ts'
import { ErrorText } from './Status.tsx'

/** Chooses the step that weights are rounded to. It is saved right away. */
export function WeightIncrementSelect() {
  const { data: settings, error: loadError, update } = useContext(SettingsContext)
  const { isBusy, error, run } = useAction()
  if (!settings) {
    return loadError ? (
      <ErrorText>{`Couldn't load your smallest weight step. ${loadError}`}</ErrorText>
    ) : null
  }

  const change = (weight_increment_kg: number) =>
    run(async () => {
      const changed = await changeSettings({ weight_increment_kg })
      update(() => changed)
    })

  return (
    <div className="weight-increment">
      <label>
        Smallest weight step
        <select
          disabled={isBusy}
          value={settings.weight_increment_kg}
          onChange={(event) => change(Number(event.target.value))}
        >
          {WEIGHT_INCREMENTS.map((step) => (
            <option key={step} value={step}>
              {step} kg
            </option>
          ))}
        </select>
      </label>
      <p className="muted">
        Kilos are rounded to this in every program. On a barbell, it is twice your smallest plate.
      </p>
      <ErrorText>{error}</ErrorText>
    </div>
  )
}
