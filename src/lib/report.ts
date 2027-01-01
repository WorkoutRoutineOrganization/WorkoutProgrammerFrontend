import type { BlockReport, LiftReport } from '../api.ts'
import { plural, shortDay } from './format.ts'
import { shareDone, signed } from './heaviness.ts'

export interface Answer {
  /** The short answer. */
  title: string
  details: string[]
}

/** How many missed workouts are named. */
const MAX_NAMED = 4

/** Whether the block was done. */
export function workAnswer(block: BlockReport): Answer {
  const { workouts, missed_workouts: missed, sets_not_logged, extra_sets } = block
  const details = [`${block.sets_done} of ${block.planned_sets} planned sets.`]
  if (missed.length === 0) {
    details.push(workouts === 1 ? 'The workout has a log.' : `All ${workouts} workouts have a log.`)
  } else {
    const named = missed.slice(0, MAX_NAMED).map(({ week, day }) => `week ${week} ${shortDay(day)}`)
    if (missed.length > MAX_NAMED) named.push(`${missed.length - MAX_NAMED} more`)
    details.push(`${missed.length} of ${plural(workouts, 'workout')} without a log: ${named.join(', ')}.`)
  }
  if (sets_not_logged > 0 && missed.length === 0)
    details.push(`${plural(sets_not_logged, 'set')} without a log, skipped or not written down.`)
  if (extra_sets > 0) details.push(`${plural(extra_sets, 'extra set')} on top.`)
  if (block.volume_percent !== null)
    details.push(`${Math.round(block.volume_percent)}% of the planned weight lifted, over all sets and reps.`)
  if (block.lighter > 0)
    details.push(`Lighter than planned in ${block.lighter} of ${block.weights_compared} logs.`)
  return { title: `${shareDone(block) ?? 0}% done`, details }
}

const EFFORT_TITLES: Record<BlockReport['effort'], string> = {
  unknown: 'Too few RPEs to tell',
  easier: 'Easier than planned',
  as_planned: 'About as planned',
  harder: 'Harder than planned',
}

/** Whether the block was as hard as planned. */
export function effortAnswer(block: BlockReport): Answer {
  const { rpe_difference, rpe_count, harder, easier } = block
  const details =
    rpe_difference === null
      ? ['No logged RPE has a target to compare it with.']
      : [
          `RPE ${signed(rpe_difference)} against the target, on average over ${plural(rpe_count, 'log')}.`,
          `Off by 1 or more: ${harder} too hard, ${easier} too easy.`,
        ]
  return { title: EFFORT_TITLES[block.effort], details }
}

const RESULT_TITLES: Record<BlockReport['result'], string> = {
  unknown: 'Too early to tell',
  up: 'Stronger',
  unclear: 'No clear change',
  mixed: 'Mixed',
  down: 'Weaker',
}

/** Whether the lifts got stronger. */
export function resultAnswer(block: BlockReport): Answer {
  const count = (outcome: 'up' | 'unclear' | 'down' | null) =>
    block.lifts.filter(({ strength }) => strength && strength.outcome === outcome).length
  const without = block.lifts.filter(({ strength }) => !strength).length
  const details: string[] = []
  const parts = [
    [count('up'), 'up'],
    [count('down'), 'down'],
    [count('unclear'), 'unclear'],
  ] as const
  const judged = parts.filter(([number]) => number > 0)
  if (judged.length > 0)
    details.push(`Estimated 1RM: ${judged.map(([number, text]) => `${plural(number, 'lift')} ${text}`).join(', ')}.`)
  const few = count(null)
  if (few > 0) details.push(`${plural(few, 'lift')} with fewer than 4 weeks of estimates.`)
  if (without > 0) details.push(`${plural(without, 'lift')} without a top set to estimate from.`)
  return { title: RESULT_TITLES[block.result], details }
}

/** What the three answers suggest together. This is reasoning, not a tested rule. */
export function reading(block: BlockReport): { title: string; text: string } {
  const { is_followed, effort, result } = block
  // A few missed sets weigh a lot in the first weeks.
  if (!block.is_finished && result === 'unknown')
    return {
      title: 'Too early to say',
      text: 'A lift needs top sets at RPE 7 or more in at least four weeks before its start and end can be compared.',
    }
  if (!is_followed) {
    if (result === 'up')
      return {
        title: 'You got stronger with less than planned',
        text: 'You may not need a bigger plan. A plan closer to what you really did is easier to keep up.',
      }
    return {
      title: 'Too little was done to judge the plan',
      text:
        effort === 'harder'
          ? 'What you did was also harder than planned, so the plan may ask too much. Try fewer sets or lower weights before changing anything else.'
          : 'The result says little about a plan that was only partly done. First find out what got in the way, or make the plan small enough to finish.',
    }
  }
  switch (result) {
    case 'up':
      return effort === 'harder'
        ? {
            title: 'You followed it and got stronger, but it was hard',
            text: 'Sets were harder than planned. Some of that may be tiredness, so be careful about adding more.',
          }
        : {
            title: 'You followed it and got stronger',
            text: 'There is no need to change much. Look below for lifts that lag behind.',
          }
    case 'unclear':
      return {
        title: 'You followed it, without a clear change',
        text: `That doesn't mean it failed: estimates can't show small gains.${
          effort === 'harder'
            ? ' Sets were harder than planned, so tiredness may hide some progress.'
            : effort === 'easier'
              ? ' Sets were easier than planned, so there may be room for more weight.'
              : ' Look at the direction over the next block before changing a lot.'
        }`,
      }
    case 'mixed':
      return {
        title: 'Some lifts went up and others down',
        text: 'Look at each lift below. Change the ones that went down, and keep the rest.',
      }
    case 'down':
      return {
        title: 'You followed it and got weaker',
        text:
          effort === 'harder'
            ? 'Sets were also harder than planned, which fits tiredness. Take an easier week first, and then see whether the strength comes back.'
            : effort === 'easier'
              ? 'Sets were easier than planned, so the weights may have been too light. Sleep, food and stress can explain it too.'
              : 'First think about sleep, food, stress and illness. If they were normal, this plan may not suit you, so change something in the next one.',
      }
    case 'unknown':
      return {
        title: 'You followed it, but the result is unknown',
        text: 'A lift needs top sets at RPE 7 or more in at least four weeks before its start and end can be compared.',
      }
  }
}

/** A lift's change in strength, such as `+6.2%`. */
export function changeText({ strength }: LiftReport): string {
  if (!strength) return '–'
  const { change_percent: change, outcome } = strength
  if (change === null) return 'Too early'
  return `${signed(change)}%${outcome === 'unclear' ? ', unclear' : ''}`
}

/** What makes some of the numbers less certain, with the lifts it is about. */
export function cautions(lifts: LiftReport[]): { lifts: string[]; text: string }[] {
  const names = (isUnsure: (lift: LiftReport) => boolean) =>
    lifts.filter(isUnsure).map(({ exercise }) => exercise)
  return [
    {
      lifts: names((lift) => lift.is_one_rep_max_newer && lift.volume_percent !== null),
      text: 'The 1RM was entered after the block began, so the share of the weight may be off.',
    },
    {
      lifts: names((lift) => lift.strength?.is_other_reps ?? false),
      text: 'The top sets had other reps at the end than at the start, which can look like a change.',
    },
  ].filter(({ lifts }) => lifts.length > 0)
}

export const weeksText = ({ first_week, last_week }: BlockReport) =>
  first_week === last_week ? `week ${first_week}` : `weeks ${first_week}–${last_week}`
