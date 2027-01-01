import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

/** Builds the real API once, before all tests, and tells them where the program is. */
export default function buildApi() {
  const folder = resolve(process.env.API_FOLDER ?? '../WorkoutProgrammer')
  if (!existsSync(resolve(folder, 'Cargo.toml'))) {
    throw new Error(
      `The API isn't in ${folder}. Clone the WorkoutProgrammer repository there, or set API_FOLDER.`,
    )
  }
  const output = execFileSync(
    'cargo',
    ['build', '--locked', '--package', 'workout-api', '--message-format=json-render-diagnostics'],
    { cwd: folder, encoding: 'utf8', maxBuffer: 2 ** 26, stdio: ['ignore', 'pipe', 'inherit'] },
  )
  const built = output
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
    .find(({ executable }) => executable)
  process.env.API_PROGRAM = built.executable
}
