import { Link, useParams } from 'react-router'
import { getProgram } from '../api.ts'
import { ProgramForm } from '../components/ProgramForm.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import { copySettings } from '../lib/draft.ts'
import { useLoad } from '../lib/useLoad.ts'

/** The form for the next block of a program that follows emerging strategies. */
export function NewBlockPage() {
  const { id = '' } = useParams()
  const { data: saved, error } = useLoad(id, () => getProgram(id))
  if (!saved) return <Loading error={error} />

  const { weeks } = saved.program
  const last = weeks[weeks.length - 1].block
  if (!last) return <ErrorText>All weeks of this program were planned in advance.</ErrorText>

  const block = { programId: saved.id, number: last.number + 1, weekCount: weeks.length }
  const { draft, notes } = copySettings(saved.settings)
  return (
    <>
      <p className="back">
        <Link to={`/programs/${id}`}>{saved.name}</Link>
      </p>
      <h1>Block {block.number}</h1>
      <p>
        This is the week you repeated in the last block. Change at least one thing that could get
        your lifts going again: the volume, the intensity, the reps of a top set, or an exercise.
        Your logs show that progress stopped, but not why, so the choice is yours.
      </p>
      <ProgramForm
        draftKey={`${id}-block-${block.number}`}
        start={draft}
        notes={notes}
        block={block}
      />
    </>
  )
}
