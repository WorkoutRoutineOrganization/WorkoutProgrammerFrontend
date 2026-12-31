import type { BlockWeek, LiftProgress, LiftState, LiftWeek, Progress } from '../api.ts'
import { plural } from './format.ts'

/** The logged weeks that the API needs before it can tell that a lift stalled. */
const MIN_WEEKS_TO_JUDGE = 5

export const STATE_TEXTS: Record<LiftState, string> = {
  too_early: 'Too early to tell',
  progressing: 'Going up',
  stalled: 'Stalled',
}

export const blockText = ({ number, phase }: BlockWeek) =>
  phase === 'easier' ? `Block ${number}, easier week` : `Block ${number}`

const names = (lifts: LiftProgress[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(lifts.map((lift) => lift.exercise))

/** What the app suggests to do next, and why. */
export function suggestionText(progress: Progress): { title: string; reason: string } {
  const { block, block_weeks, easier_weeks, suggested_easier_weeks, suggestion, lifts } = progress
  const inState = (state: LiftState) => lifts.filter((lift) => lift.state === state)
  const stalled = inState('stalled')
  const progressing = inState('progressing')
  switch (suggestion) {
    case 'finish_week':
      return {
        title: 'Finish this week',
        reason: 'After its last workout, the app suggests what to do next.',
      }
    case 'repeat':
      return {
        title: 'Repeat the week',
        reason:
          stalled.length + progressing.length === 0
            ? `It takes ${MIN_WEEKS_TO_JUDGE} logged weeks to see whether a lift has stalled. Pick the weights by RPE, so they go up when you get stronger.`
            : stalled.length === 0
              ? `Still going up: ${names(progressing)}.`
              : `${names(stalled)} stalled, but ${names(progressing)} still ${progressing.length === 1 ? 'goes' : 'go'} up.`,
      }
    case 'easier_week':
      return block.phase === 'easier'
        ? {
            title: 'Take another easier week',
            reason: `You did ${easier_weeks} of ${suggested_easier_weeks} that suit a block of ${plural(block_weeks, 'week')}.`,
          }
        : {
            title: 'Take an easier week',
            reason: `Stalled: ${names(stalled)}. The last two weeks were no better than two earlier ones.`,
          }
    case 'new_block':
      return {
        title: 'Start a new block',
        reason: 'The easier weeks are done. Change the week you repeat, so that it works again.',
      }
  }
}

/** Splits a lift's weeks where a line shouldn't connect them. */
export function byBlock(weeks: LiftWeek[]): LiftWeek[][] {
  const blocks: LiftWeek[][] = []
  for (const week of weeks) {
    const current = blocks[blocks.length - 1]
    if (current?.[0].block === week.block) current.push(week)
    else blocks.push([week])
  }
  return blocks
}

/**
 * The lowest and highest value of a chart's scale. It covers at least 10% of the
 * weight, so that normal ups and downs don't look like big changes.
 */
export function chartRange(values: number[]): [number, number] {
  const [min, max] = [Math.min(...values), Math.max(...values)]
  const middle = (min + max) / 2
  const half = Math.max((max - min) / 2, middle * 0.05)
  return [middle - half, middle + half]
}
