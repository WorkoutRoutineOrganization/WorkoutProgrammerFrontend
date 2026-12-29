import { Link } from 'react-router'
import { listPrograms } from '../api.ts'
import { Loading } from '../components/Status.tsx'
import { showDate } from '../lib/format.ts'
import { useLoad } from '../lib/useLoad.ts'

export function ProgramsPage() {
  const { data: programs, error } = useLoad('programs', listPrograms)
  return (
    <>
      <div className="title">
        <h1>Programs</h1>
        <Link className="button primary" to="/programs/new">
          New program
        </Link>
      </div>
      {!programs ? (
        <Loading error={error} />
      ) : programs.length === 0 ? (
        <p>
          No saved programs yet. Create one from your exercises, the days you train, and how hard
          each week should be.
        </p>
      ) : (
        <ul className="list">
          {programs.map((program) => (
            <li key={program.id}>
              <Link to={`/programs/${program.id}`}>
                <strong>{program.name}</strong>
                <span className="muted">Created {showDate(program.created_at.slice(0, 10))}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
