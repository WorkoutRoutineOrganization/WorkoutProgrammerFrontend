// The texts of the guides next to the diagrams. Suggested values need a source, and say
// how good it is. Where there is none, they say so instead of making one up.

import type { Shown } from '../lib/coverage.ts'
import type { Metric } from './GuidedPanel.tsx'

const POWERLIFTERS = 'https://pubmed.ncbi.nlm.nih.gov/34527944/'
const VOLUME = 'https://sportrxiv.org/index.php/server/preprint/view/460'
const PRILEPIN = 'https://liftvault.com/resources/prilepins-table-inol/'
const LOADS = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7927075/'

export const COVERAGE_GUIDE: Record<Shown, Metric> = {
  sets: {
    name: 'All sets',
    about: 'Every set for a muscle, whatever it trains. It shows where the work goes.',
    aim: 'Hard and easy sets count the same here, so it has no target. Use the qualities instead.',
    evidence: 'none',
  },
  max_strength: {
    name: 'Max strength',
    about: (
      <>
        Sets of <a href={LOADS}>1 to 5 reps at 80% of the 1RM or more</a>, for lifting the most
        once.
      </>
    ),
    aim: (
      <>
        About <a href={POWERLIFTERS}>3 to 6 of these sets a week for each powerlift</a> are the
        least that still helps, going by 25 powerlifters and their coaches. More sets{' '}
        <a href={VOLUME}>add less and less</a>. A muscle&rsquo;s number here adds up all of its
        lifts.
      </>
    ),
    evidence: 'limited',
  },
  max_power: {
    name: 'Max power',
    about:
      'Every set of a competition or max power exercise, such as a snatch or pull. They still build some strength and muscle, which isn’t shown.',
    aim: 'We found no tested number of weekly sets for power. Counting them for each muscle has no research behind it either.',
    evidence: 'none',
  },
  hypertrophy: {
    name: 'Hypertrophy',
    about: (
      <>
        Sets that build muscle: 5 reps or more with at most 5 left, and all volume dropsets. Growth{' '}
        <a href="https://sportrxiv.org/index.php/server/preprint/view/295">
          increases gradually closer to failure
        </a>
        , so this limit is a simplification.
      </>
    ),
    aim: (
      <>
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8884877/">12 to 20 sets a week</a> for
        each muscle you want to grow, from a review of 7 studies of trained young men. With little
        time,{' '}
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772/">at least 4</a>. The review
        counted sets in full where a muscle only assists. This app counts them as half, so its
        numbers are lower.
      </>
    ),
    evidence: 'studies',
  },
  strength_endurance: {
    name: 'Strength endurance',
    about: 'Sets of 15 reps or more, with at most 5 left.',
    aim: (
      <>
        We found no tested number of weekly sets. The <a href={LOADS}>evidence is mixed</a> on
        whether long sets build it better than heavy ones.
      </>
    ),
    evidence: 'none',
  },
  mobility: {
    name: 'Mobility',
    about: 'The minutes of its drills, for one side only. They never count as sets.',
    aim: (
      <>
        About 10 minutes a week for a muscle that needs more range. In{' '}
        <a href="https://fisiologiadelejercicio.com/wp-content/uploads/2024/12/Optimising-the-Dose-of-Static-Stretching-to-Improve-Flexibility.pdf">
          a review of 189 studies
        </a>{' '}
        of static stretching, gains leveled off there.{' '}
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10980866">Another review</a> found no link
        with the total time.
      </>
    ),
    evidence: 'limited',
  },
}

export const COVERAGE_NOTES = (
  <ul>
    <li>
      A set counts as one for the muscles an exercise trains directly, and as half for those that
      only assist. This <a href={VOLUME}>fitted the research best</a> for muscle growth and
      strength.
    </li>
    <li>
      One set can train two qualities, such as hypertrophy together with max strength or strength
      endurance.
    </li>
    <li>Lifts that also train a mobility position aren&rsquo;t included in its minutes.</li>
    <li>The shades only compare muscles. They aren&rsquo;t targets.</li>
  </ul>
)

export const HEAVINESS_GUIDE: Metric[] = [
  {
    name: 'INOL',
    about:
      'The reps divided by 100 minus the percentage, added up over all sets. One number for volume and intensity together, to compare weeks of the same lift.',
    aim: (
      <>
        For one lift,{' '}
        <a href="https://www.elitefts.com/wp/wp-content/uploads/2022/03/Hristove-article.pdf">
          Hristo Hristov
        </a>
        , a coach, suggests 0.4 to 1 in a workout, or 1 to 2 when building up. In a week, under 2 is easy, 2
        to 3 is tough, and 3 to 4 is brutal and only for a short time. These limits aren&rsquo;t
        for the sum of all lifts.
      </>
    ),
    evidence: 'coach',
  },
  {
    name: 'Average intensity',
    about: 'The average percentage of the 1RM over all reps.',
    aim: (
      <>
        <a href="https://link.springer.com/article/10.1007/s40279-024-02006-3">Heavier loads</a>{' '}
        tend to build more strength, but we found no tested average to aim for. Compare it with
        your other weeks.
      </>
    ),
    evidence: 'none',
  },
  {
    name: 'Reps at 80% or more',
    about: 'The reps with weights that build max strength best.',
    aim: (
      <>
        The least that still helps is about{' '}
        <a href={POWERLIFTERS}>3 to 6 sets of 1 to 5 reps above 80% a week</a> for each powerlift.
        This comes from 25 powerlifters and their coaches. For Olympic lifts,{' '}
        <a href={PRILEPIN}>Prilepin&rsquo;s chart</a> gives a rule of thumb: 10 to 20 reps for one
        lift in a workout at 80 to 89%.
      </>
    ),
    evidence: 'limited',
  },
  {
    name: 'Reps at 90% or more',
    about: 'The part of those reps that is close to a max.',
    aim: (
      <>
        4 to 10 reps for one lift in a workout, from <a href={PRILEPIN}>Prilepin&rsquo;s chart</a>.
        It sums up what successful Soviet-era weightlifters did, and wasn&rsquo;t tested against
        other amounts. Not every week needs them.
      </>
    ),
    evidence: 'coach',
  },
]

export const HEAVINESS_NOTES = (
  <ul>
    <li>
      Sets that only go by the reps left have no percentage, so they aren&rsquo;t included. Weeks
      with such sets are harder than their INOL.
    </li>
    <li>
      INOL for all lifts is their sum, which only makes sense between weeks with the same lifts.
    </li>
    <li>
      Logged sets use their weight and your current 1RM. When you change the 1RM, earlier weeks
      change too.
    </li>
  </ul>
)

export const ADHERENCE_GUIDE: Metric[] = [
  {
    name: 'Planned sets done',
    about: 'The share of the planned sets that you logged, up to the last logged workout.',
    aim: 'We found no tested limit. Close to 100% means that the plan fits your week. If it stays well below, a smaller plan may suit you better.',
    evidence: 'none',
  },
  {
    name: 'RPE against the target',
    about:
      'The logged RPE minus the planned one. Above 0 was harder than planned, and below 0 easier.',
    aim: (
      <>
        Around 0. Less than 1 off says little, because people misjudge the reps they have left by{' '}
        <a href="https://sportrxiv.org/index.php/server/preprint/view/67">about 1 on average</a>.
        If it keeps rising while the weights follow the plan, you may be tired, or the 1RM may be
        too high. That is our reasoning, not a tested rule. When a lift is at least 1 off in three
        workouts in a row, this section suggests what to do.
      </>
    ),
    evidence: 'none',
  },
]

export const ADHERENCE_NOTES = (
  <ul>
    <li>
      Workouts after the last logged one aren&rsquo;t due yet. Extra sets don&rsquo;t make up for
      missing ones.
    </li>
    <li>
      Top sets have an exact target RPE. Sets with 1–3 reps left have RPE 7 to 9, and only what is
      outside it counts. Other sets have no target.
    </li>
    <li>
      If you take weight off to stay at the target, the difference stays at 0. Look at the average
      intensity under &ldquo;How heavy it is&rdquo; as well.
    </li>
  </ul>
)

export const REPORT_GUIDE: Metric[] = [
  {
    name: 'Was it done?',
    about:
      'The planned sets that you logged, and the weight you lifted in all sets and reps, as a share of the plan. The weight needs a 1RM and a planned percentage.',
    aim: (
      <>
        We found no tested limit. Below 80%, the report doesn&rsquo;t judge the plan, which is our
        choice. Sets and weight are both here because showing up isn&rsquo;t everything: in{' '}
        <a href="https://pubmed.ncbi.nlm.nih.gov/31436734/">a study of cancer patients</a>, 80% of
        sessions were attended, but 85% of people had to do less in some of them.
      </>
    ),
    evidence: 'none',
  },
  {
    name: 'Was it as hard as planned?',
    about: 'The logged RPE minus the target, on average. It takes at least three.',
    aim: (
      <>
        Less than 1 off counts as planned, because people misjudge the reps they have left by{' '}
        <a href="https://sportrxiv.org/index.php/server/preprint/view/67">about 1 on average</a>.
      </>
    ),
    evidence: 'limited',
  },
  {
    name: 'Did you get stronger?',
    about:
      'The estimated 1RM in the last two weeks with a top set, compared with the first two. It takes at least four weeks.',
    aim: (
      <>
        From 5% on, the report calls a change clear. Even tested 1RMs typically vary by{' '}
        <a href="https://pubmed.ncbi.nlm.nih.gov/32681399/">about 4%</a> from one test to the next.
        We worked out the 5% from that with{' '}
        <a href="https://statistics.sportsci.org/resource/stats/Hopkins_SportsMed_rely_00.pdf">
          a rule from a sports statistician
        </a>
        , but it isn&rsquo;t tested for estimates from RPE. A smaller gain can still be real.
      </>
    ),
    evidence: 'limited',
  },
]

export const REPORT_NOTES = (
  <ul>
    <li>
      The report can&rsquo;t prove that the plan caused the result. Sleep, food and stress matter
      too.
    </li>
    <li>
      Weights are compared using your current 1RM. If you changed it after the block began, they
      look lighter or heavier than they were. Such lifts are marked.
    </li>
    <li>
      &ldquo;Going up&rdquo; in emerging strategies reacts to smaller changes than this report,
      because it only decides whether to repeat the week.
    </li>
    <li>Extra sets don&rsquo;t make up for missing ones, but their weight counts.</li>
  </ul>
)
