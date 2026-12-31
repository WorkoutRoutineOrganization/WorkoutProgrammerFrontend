import type { Draft } from './draft.ts'

// Unfinished programs are kept in the browser tab, because leaving the page or a phone
// reloading it would otherwise lose a long form.

const storageKey = (key: string) => `program-draft:${key}`

export function keptDraft(key: string): Draft | undefined {
  try {
    const kept = sessionStorage.getItem(storageKey(key))
    // Drafts from older versions lack these.
    const added = { method: 'planned_weeks', mobility: [] }
    return kept === null ? undefined : { ...added, ...JSON.parse(kept) }
  } catch {
    return undefined
  }
}

export function keepDraft(key: string, draft: Draft) {
  try {
    sessionStorage.setItem(storageKey(key), JSON.stringify(draft))
  } catch {
    // Storage can be turned off. The form works without it.
  }
}

export function forgetDraft(key: string) {
  try {
    sessionStorage.removeItem(storageKey(key))
  } catch {
    // As above.
  }
}
