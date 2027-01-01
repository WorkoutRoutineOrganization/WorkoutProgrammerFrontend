import type { ProgramGoal, ReviewComment } from '../api.ts'

export const PROGRAM_GOAL_NAMES: Record<ProgramGoal, string> = {
  strength: 'Strength',
  hypertrophy: 'Muscle growth',
  weightlifting: 'Weightlifting',
}
export const PROGRAM_GOALS = Object.keys(PROGRAM_GOAL_NAMES) as ProgramGoal[]

/** The comments of each kind, in the order they came. */
export const sortComments = (comments: ReviewComment[]) => ({
  questions: comments.filter(({ kind }) => kind === 'question'),
  fits: comments.filter(({ kind }) => kind === 'fits'),
})

const storageKey = (program: string) => `review-goal:${program}`

/** The goal chosen for a program in this browser, if any. */
export function keptGoal(program: string): ProgramGoal | undefined {
  try {
    const kept = localStorage.getItem(storageKey(program))
    return PROGRAM_GOALS.find((goal) => goal === kept)
  } catch {
    // Storage can be turned off. The choice then lasts until the page is left.
    return undefined
  }
}

/** Remembers a program's goal, or forgets it without one. */
export function keepGoal(program: string, goal?: ProgramGoal) {
  try {
    if (goal) localStorage.setItem(storageKey(program), goal)
    else localStorage.removeItem(storageKey(program))
  } catch {
    // As above.
  }
}

/** Gives the goal of a draft to the program it was saved as. */
export function moveGoal(draft: string, program: string) {
  const goal = keptGoal(draft)
  if (!goal) return
  keepGoal(program, goal)
  keepGoal(draft)
}
