import { useSearchParams } from 'react-router'
import { getProgram } from '../api.ts'
import { ProgramForm } from '../components/ProgramForm.tsx'
import { Loading } from '../components/Status.tsx'
import { copySettings, newDraft } from '../lib/draft.ts'
import { useLoad } from '../lib/useLoad.ts'

/** The form for a new program, which can start from a saved one with `?from=`. */
export function NewProgramPage() {
  const [params] = useSearchParams()
  const from = params.get('from')
  const { data, error } = useLoad(from ?? 'new', async () =>
    from === null
      ? { draft: newDraft(), notes: [] }
      : copySettings((await getProgram(from)).settings),
  )
  return (
    <>
      <h1>New program</h1>
      {data ? (
        <ProgramForm key={from} draftKey={from ?? 'new'} start={data.draft} notes={data.notes} />
      ) : (
        <Loading error={error} />
      )}
    </>
  )
}
