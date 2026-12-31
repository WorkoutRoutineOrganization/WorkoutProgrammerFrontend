import { useState } from 'react'

/** A choice about how the page looks, which the browser remembers under `key`. */
export function useKeptChoice(key: string, initial: () => boolean) {
  const [isOn, setIsOn] = useState(() => {
    try {
      const kept = localStorage.getItem(key)
      if (kept !== null) return kept === 'true'
    } catch {
      // Storage can be turned off. The choice then lasts until the page is left.
    }
    return initial()
  })

  function change(isOn: boolean) {
    setIsOn(isOn)
    try {
      localStorage.setItem(key, `${isOn}`)
    } catch {
      // As above.
    }
  }
  return [isOn, change] as const
}
