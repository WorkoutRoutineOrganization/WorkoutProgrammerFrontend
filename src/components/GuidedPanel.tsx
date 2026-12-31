import type { ReactNode } from 'react'
import { useId } from 'react'
import { useKeptChoice } from '../lib/kept.ts'

/** How well a suggested value is supported. */
export type Evidence = 'studies' | 'limited' | 'coach' | 'none'

const EVIDENCE_TEXTS: Record<Evidence, string> = {
  studies: 'Supported by studies',
  limited: 'Limited evidence',
  coach: 'One coach’s rule of thumb',
  none: 'No tested target',
}

/** What a metric means, and what to aim for. */
export interface Metric {
  name: string
  about: ReactNode
  aim: ReactNode
  evidence: Evidence
}

interface Props {
  /** Tells the panels apart, to remember which guides are open. */
  id: string
  className?: string
  metrics: Metric[]
  /** What else to know about the numbers. */
  notes: ReactNode
  children: ReactNode
}

/**
 * A card with diagrams, and a guide to them that can be hidden. The guide is a column
 * next to them where there is room, and otherwise starts out hidden above them.
 */
export function GuidedPanel({ id, className = '', metrics, notes, children }: Props) {
  const contentId = useId()
  const [isOpen, setIsOpen] = useKeptChoice(
    `guide:${id}`,
    () => matchMedia('(min-width: 56rem)').matches,
  )
  const [showsAims, setShowsAims] = useKeptChoice(`guide-aims:${id}`, () => true)

  return (
    <div className={`card guided ${isOpen ? 'open' : ''}`}>
      <aside
        className={`guide ${metrics.length === 1 ? 'short' : ''}`}
        aria-label="Guide to the numbers"
      >
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={contentId}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? 'Hide guide' : 'What do these numbers mean?'}
        </button>
        <div id={contentId} hidden={!isOpen}>
          <label className="check">
            <input
              type="checkbox"
              checked={showsAims}
              onChange={({ target }) => setShowsAims(target.checked)}
            />
            Show what to aim for
          </label>
          {metrics.map(({ name, about, aim, evidence }) => (
            <section key={name}>
              <h4>{name}</h4>
              <p>{about}</p>
              {showsAims && (
                <div className={`aim ${evidence}`}>
                  <strong>{EVIDENCE_TEXTS[evidence]}</strong>
                  <p>{aim}</p>
                </div>
              )}
            </section>
          ))}
          <details>
            <summary>More about the numbers</summary>
            {notes}
          </details>
        </div>
      </aside>
      <div className={`coverage ${className}`}>{children}</div>
    </div>
  )
}
