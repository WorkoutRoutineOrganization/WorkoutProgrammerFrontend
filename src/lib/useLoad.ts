import { useCallback, useEffect, useState } from 'react'

interface Loaded<T> {
  key: string
  data?: T
  error?: string
}

/**
 * Loads data when a component appears and whenever `key` changes. `key` must
 * change with everything that `load` depends on. Without data or an error, it is
 * still loading.
 */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [loaded, setLoaded] = useState<Loaded<T>>()

  useEffect(() => {
    let isCurrent = true
    load().then(
      (data) => isCurrent && setLoaded({ key, data }),
      (error: unknown) => isCurrent && setLoaded({ key, error: errorMessage(error) }),
    )
    return () => {
      isCurrent = false
    }
    // `key` stands for `load`, which is a new function on every render.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  /** Changes the loaded data, such as after saving a change to it. */
  const update = useCallback((change: (data: T) => T) => {
    setLoaded((loaded) =>
      loaded?.data === undefined ? loaded : { ...loaded, data: change(loaded.data) },
    )
  }, [])

  // What was loaded for an earlier key isn't shown.
  const current = loaded?.key === key ? loaded : undefined
  return { data: current?.data, error: current?.error, update }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}
