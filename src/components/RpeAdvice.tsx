import type { OffTarget } from '../api.ts'
import { signed } from '../lib/heaviness.ts'

/**
 * A suggestion for a lift that is consistently harder or easier than planned. Either the
 * weight is wrong or the ratings are, and the logs can't tell which.
 */
export function RpeAdvice({ lift }: { lift: OffTarget }) {
  const { exercise, rpe_difference, workouts, work, is_fast } = lift
  const isHard = rpe_difference > 0
  // Doing more than planned explains a high RPE, and doing less a low one.
  const isExplained = work === (isHard ? 'more' : 'less')
  return (
    <section className="note rpe-advice">
      <h4>
        {exercise} is consistently {isHard ? 'harder' : 'easier'} than planned
      </h4>
      <p>
        RPE {signed(rpe_difference)} on average, and at least 1 off in each of the last {workouts}{' '}
        workouts.{' '}
        {isExplained
          ? `You lifted ${isHard ? 'more' : 'less'} weight or ${isHard ? 'more' : 'fewer'} reps than planned, which can explain it. Try the planned ones first.`
          : `Either the weight is too ${isHard ? 'heavy' : 'light'} for now, or you rate your sets too ${isHard ? 'high' : 'low'}.`}
      </p>
      {!isExplained && (
        <ol>
          <li>
            <strong>Check your ratings first</strong>, in one of the ways below.
          </li>
          <li>
            <strong>If they are right, change the weight.</strong>{' '}
            {isHard
              ? 'Take a little off, or lower the 1RM for this lift. If you are just tired, an easier week may be enough.'
              : 'Add a little, or raise the 1RM for this lift.'}
          </li>
          <li>
            <strong>If they are wrong, keep the weight</strong> and correct your next ratings by as
            much as you were off.
          </li>
        </ol>
      )}
      {!isExplained && (
        <details>
          <summary>How to check your ratings</summary>
          <ul>
            {is_fast ? (
              <li>
                <strong>Don&rsquo;t take this lift to failure.</strong> Technique usually gives way
                before strength does, so it says little about the reps you had left.
              </li>
            ) : (
              <li>
                <strong>Anchor set:</strong> on your last set of the day, guess how many reps you
                could do, then do as many as you can with good technique, and count. Use safety bars
                or a spotter. Once every few weeks is enough. Log only the planned sets. It shows
                how far off you are now, but it isn&rsquo;t clear that it makes later ratings
                better:{' '}
                <a href="https://pubmed.ncbi.nlm.nih.gov/37436724/">one small study</a> found no
                clear improvement, and{' '}
                <a href="https://digitalcommons.wku.edu/ijesab/vol11/iss11/76">another</a> did.
              </li>
            )}
            <li>
              <strong>A second opinion:</strong> film the set, or have a coach or training partner
              guess your reps left before you say yours. They aren&rsquo;t exact either. In{' '}
              <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9588140/">a study of 259 coaches</a>{' '}
              watching videos, they were off by about 1 rep near the end of a set, and by more
              before that.
            </li>
          </ul>
        </details>
      )}
    </section>
  )
}
