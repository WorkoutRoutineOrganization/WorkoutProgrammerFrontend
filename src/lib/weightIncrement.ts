import { createContext, useContext } from 'react'
import type { Settings } from '../api.ts'
import type { useLoad } from './useLoad.ts'

/** The steps between weights that the API accepts, in kg. */
export const WEIGHT_INCREMENTS = [0.5, 1, 1.25, 2, 2.5, 5]

/** Used until the setting is loaded, and if that fails. It is also the API's default. */
const DEFAULT_INCREMENT = 0.5

export const SettingsContext = createContext<ReturnType<typeof useLoad<Settings>>>({
  data: undefined,
  error: undefined,
  update: () => {},
})

/** The smallest step between two weights that the user can load, in kg. */
export const useWeightIncrement = () =>
  useContext(SettingsContext).data?.weight_increment_kg ?? DEFAULT_INCREMENT
