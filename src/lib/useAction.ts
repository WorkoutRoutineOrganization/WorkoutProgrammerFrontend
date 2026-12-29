import { useState } from 'react'
import { errorMessage } from './useLoad.ts'

/** Runs a request started by the user, one at a time, and keeps its error. */
export function useAction() {
  const [isBusy, setIsBusy] = useState(false)
  const [error, setError] = useState('')

  async function run(action: () => Promise<void>) {
    if (isBusy) return
    setIsBusy(true)
    setError('')
    try {
      await action()
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  return { isBusy, error, setError, run }
}
