import type { LiftRatio } from '../api.ts'
import { ratioDetail } from '../lib/maxes.ts'

/** How the user's lifts compare with each other, next to what some athletes had. */
export function LiftRatios({ ratios }: { ratios: LiftRatio[] }) {
  return (
    <section className="card ratios">
      <h2>Your lifts compared</h2>
      <p className="muted">
        These describe elite weightlifters and aren't targets. A big gap can hint at technique or
        strength, but build and training history matter too. Normal variation between tests alone
        can move a ratio by about 5 points.
      </p>
      <ul>
        {ratios.map((ratio) => {
          const { lift, compared_with, percent, reference } = ratio
          return (
            <li key={`${lift}/${compared_with}`}>
              <strong>
                {percent === null
                  ? `${lift} and ${compared_with.toLowerCase()}`
                  : `${lift} is ${percent}% of ${compared_with.toLowerCase()}`}
              </strong>
              <p>{ratioDetail(ratio)}</p>
              <p className="muted">
                Men about {reference.men_percent}%, women about {reference.women_percent}%:{' '}
                <a href={reference.source} target="_blank" rel="noreferrer">
                  {reference.athletes.toLocaleString('en')} {reference.group}
                </a>
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
