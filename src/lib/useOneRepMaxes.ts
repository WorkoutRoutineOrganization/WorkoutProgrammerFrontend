import { listOneRepMaxes } from '../api.ts'
import { useLoad } from './useLoad.ts'

/** Every 1RM that was entered. They are the same in every program. */
export const useOneRepMaxes = () => useLoad('one-rep-maxes', listOneRepMaxes)
