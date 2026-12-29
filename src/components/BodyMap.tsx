import type { Muscle, SetCounts } from '../api.ts'
import type { ShownQuality } from '../lib/coverage.ts'
import { MUSCLE_NAMES, shade } from '../lib/coverage.ts'

// Half of each figure, which is mirrored for the other half. The middle is at x = 50.
type Shapes = [Muscle | null, string][]

const HEAD = 'M50 4 C42 4 40 10 40.5 16 C41 23 45 28 50 28 Z'
const FOREARM = 'M18 88 L27 90 L22 118 L16 128 L11 126 L13 112 Z'
const FOOT = 'M35 215 L44 215 L44 223 L31 223 Z'

const FRONT: Shapes = [
  [null, HEAD],
  [null, 'M50 29 L44 27 L43 35 L31 40 L50 42 Z'],
  [null, FOREARM],
  [null, FOOT],
  [null, 'M34 73 L39 78 L40 105 L33 109 L32 100 Z'],
  ['side_delts', 'M27 41 C20 43 17 50 18 59 L22 57 C22 50 24 45 27 41 Z'],
  ['front_delts', 'M29 41 C25 45 23 51 23.5 58 L31 54 L35 42 Z'],
  ['chest', 'M37 43 L49 44 L49 64 C44 70 36 69 32 63 L33 54 Z'],
  ['biceps', 'M19 62 L30 58 L30 70 L27 87 L18 85 Z'],
  ['abs', 'M41 71 L49 68 L49 112 L45 110 L42 104 Z'],
  ['quads', 'M33 112 L41 111 L46 142 L44 164 L35 164 L30 140 Z'],
  ['adductors', 'M43 112 L49 116 L48.5 140 L47 144 Z'],
  [null, 'M35 167 L44 167 L44 180 L42 212 L36 212 L33 185 Z'],
]

const BACK: Shapes = [
  [null, HEAD],
  [null, FOREARM],
  [null, FOOT],
  ['upper_back', 'M49 29 L44 29 L43 36 L33 41 L36 52 L43 66 L49 74 Z'],
  ['side_delts', 'M27 41 C20 43 17 50 18 59 L22 57 C22 50 24 45 27 41 Z'],
  ['rear_delts', 'M29 41 C25 45 23 51 23.5 58 L33 53 L31 41 Z'],
  ['triceps', 'M19 62 L30 58 L30 70 L27 87 L18 85 Z'],
  ['lats', 'M33 56 L35 54 L42 68 L48 77 L42 92 L36 84 Z'],
  ['lower_back', 'M49 79 L43 93 L41 104 L49 107 Z'],
  ['glutes', 'M39 105 L49 110 L49 129 C43 134 35 132 32 126 L34 110 Z'],
  ['hamstrings', 'M32 131 C36 135 41 135 44 134 L45 150 L43 168 L35 168 L31 148 Z'],
  ['adductors', 'M46 133 L49 131 L48.5 146 L47 152 Z'],
  ['calves', 'M35 171 L43 171 C46 182 44 192 42 200 L36 200 C33 190 32 181 35 171 Z'],
  [null, 'M36.5 202 L42 202 L42 213 L36.5 213 Z'],
]

interface Props {
  muscles: Record<Muscle, SetCounts>
  quality: ShownQuality
  chosen?: Muscle
  onChoose: (muscle: Muscle) => void
}

/** A body from both sides, where muscles with more sets stand out more. */
export function BodyMap({ muscles, quality, chosen, onChoose }: Props) {
  const half = (shapes: Shapes) =>
    shapes.map(([muscle, path], index) =>
      muscle ? (
        <path
          key={index}
          d={path}
          className={`muscle shade-${shade(muscles[muscle][quality])} ${muscle === chosen ? 'chosen' : ''}`}
          onPointerEnter={() => onChoose(muscle)}
          onClick={() => onChoose(muscle)}
        >
          <title>{MUSCLE_NAMES[muscle]}</title>
        </path>
      ) : (
        <path key={index} d={path} className="body" />
      ),
    )
  // The table next to it has the same numbers as text.
  return (
    <div className="body-map" aria-hidden="true">
      {[
        { name: 'Front', shapes: FRONT },
        { name: 'Back', shapes: BACK },
      ].map(({ name, shapes }) => (
        <figure key={name}>
          <svg viewBox="8 0 84 226">
            <g>{half(shapes)}</g>
            <g transform="matrix(-1 0 0 1 100 0)">{half(shapes)}</g>
          </svg>
          <figcaption className="muted">{name}</figcaption>
        </figure>
      ))}
    </div>
  )
}
