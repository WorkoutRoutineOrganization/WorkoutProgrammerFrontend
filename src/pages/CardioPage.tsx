import type { CardioLog } from '../api.ts'
import { deleteCardio, listCardio } from '../api.ts'
import { CardioForm } from '../components/CardioForm.tsx'
import { CardioWeeks } from '../components/CardioWeeks.tsx'
import { ErrorText, Loading } from '../components/Status.tsx'
import { cardioDetail, cardioText, lastWeeks } from '../lib/cardio.ts'
import { showDate, today } from '../lib/format.ts'
import { useAction } from '../lib/useAction.ts'
import { useLoad } from '../lib/useLoad.ts'

const WEEKS_SHOWN = 8

export function CardioPage() {
  const { data: logs, error, update } = useLoad('cardio', listCardio)
  return (
    <>
      <h1>Cardio</h1>
      {logs ? (
        <>
          <div className="cardio">
            <CardioForm logs={logs} onLogged={(log) => update((logs) => add(logs, log))} />
            <CardioWeeks weeks={lastWeeks(logs, today(), WEEKS_SHOWN)} />
          </div>
          <h2>Sessions</h2>
          <Sessions
            logs={logs}
            onRemoved={(id) => update((logs) => logs.filter((log) => log.id !== id))}
          />
        </>
      ) : (
        <Loading error={error} />
      )}
    </>
  )
}

/** Adds a new log where the API would list it: by date, before others from that day. */
function add(logs: CardioLog[], log: CardioLog): CardioLog[] {
  const index = logs.findIndex((other) => other.performed_on <= log.performed_on)
  return index === -1 ? [...logs, log] : logs.toSpliced(index, 0, log)
}

interface SessionsProps {
  logs: CardioLog[]
  onRemoved: (id: number) => void
}

function Sessions({ logs, onRemoved }: SessionsProps) {
  const { isBusy, error, run } = useAction()

  function confirmRemove(log: CardioLog) {
    const date = showDate(log.performed_on)
    if (!confirm(`Delete ${cardioText(log)} from ${date}? This can't be undone.`)) return
    run(async () => {
      await deleteCardio(log.id)
      onRemoved(log.id)
    })
  }

  if (logs.length === 0) return <p className="muted">Nothing is logged yet.</p>
  return (
    <>
      <ErrorText>{error}</ErrorText>
      <ul className="logs">
        {logs.map((log) => (
          <li key={log.id}>
            <div>
              <strong>{cardioText(log)}</strong>
              {cardioDetail(log) && <span>{cardioDetail(log)}</span>}
              <span className="muted">{showDate(log.performed_on)}</span>
            </div>
            <button
              type="button"
              disabled={isBusy}
              aria-label={`Delete ${cardioText(log)} from ${showDate(log.performed_on)}`}
              onClick={() => confirmRemove(log)}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
