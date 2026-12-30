import type { ReactNode } from 'react'
import { getSettings } from '../api.ts'
import { useLoad } from '../lib/useLoad.ts'
import { SettingsContext } from '../lib/weightIncrement.ts'

/** Loads the settings once for the whole app. */
export function SettingsProvider({ children }: { children: ReactNode }) {
  return <SettingsContext value={useLoad('settings', getSettings)}>{children}</SettingsContext>
}
