import { type ChildProcess, spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { type Locator, type Page, test as base, expect } from '@playwright/test'
import { preview } from 'vite'

export { expect }

/** The real API, with a database that only one test uses. */
class Api {
  #process?: ChildProcess
  #port = 0
  readonly #database: string

  constructor(database: string) {
    this.#database = database
  }

  get url() {
    return `http://127.0.0.1:${this.#port}`
  }

  /** Starts on any free port the first time, and on the same one after that. */
  async start() {
    const started = spawn(process.env.API_PROGRAM!, {
      env: { ...process.env, PORT: `${this.#port}`, DATABASE_PATH: this.#database },
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    this.#process = started
    for await (const line of createInterface({ input: started.stdout })) {
      const port = /^Listening on .*:(\d+)$/.exec(line)?.[1]
      if (port) {
        this.#port = Number(port)
        return
      }
    }
    throw new Error("The API didn't start.")
  }

  async stop() {
    const running = this.#process
    this.#process = undefined
    if (!running || running.exitCode !== null) return
    const exited = once(running, 'exit')
    running.kill()
    await exited
  }
}

/**
 * Gives each test its own API, database and web server, so that tests can't affect
 * each other. Any uncaught error on a page fails the test.
 */
export const test = base.extend<{ api: Api }>({
  // Playwright only accepts this way of writing that it needs nothing.
  // oxlint-disable-next-line no-empty-pattern
  api: async ({}, provide, testInfo) => {
    const api = new Api(testInfo.outputPath('workouts.db'))
    await api.start()
    await provide(api)
    await api.stop()
  },
  baseURL: async ({ api }, provide) => {
    // Read by vite.config.ts, so the same proxy is used as outside the tests.
    process.env.API_URL = api.url
    const server = await preview({ preview: { port: 0 }, logLevel: 'silent' })
    const address = server.httpServer.address()
    if (!address || typeof address === 'string') throw new Error("The app didn't start.")
    await provide(`http://localhost:${address.port}`)
    await server.close()
  },
  page: async ({ page }, provide) => {
    const errors: Error[] = []
    page.on('pageerror', (error) => errors.push(error))
    await provide(page)
    expect(errors, 'uncaught errors on the page').toEqual([])
  },
})

/** Types an exercise name and picks it from the suggestions. Returns its card. */
export async function pickExercise(page: Page, number: number, name: string) {
  const field = page.getByRole('combobox', { name: `Exercise ${number}`, exact: true })
  await field.fill(name.toLowerCase())
  await page.getByRole('option', { name: new RegExp(`^${name}`) }).click()
  await expect(field).toHaveValue(name)
  return page.getByRole('article', { name, exact: true })
}

/** The checkboxes are hidden behind their labels, which is what a user taps. */
export const chooseDay = (card: Locator, day: string) =>
  card.getByRole('group', { name: 'Days' }).getByText(day, { exact: true }).click()

export const chooseWeek = async (page: Page, week: number, intensity: string, volume: string) => {
  await page.getByLabel(`Week ${week} intensity`).selectOption(intensity)
  await page.getByLabel(`Week ${week} volume`).selectOption(volume)
}

export async function previewAndSave(page: Page, name: string) {
  await page.getByRole('button', { name: 'Preview program' }).click()
  await page.getByLabel('Program name').fill(name)
  await page.getByRole('button', { name: 'Save program' }).click()
  await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible()
  await expect(page).toHaveURL(/\/programs\/\d+$/)
}

/** Makes and saves a program of one week, in which the bench press is trained on Monday. */
export async function saveBenchProgram(page: Page, name: string, sets = 'No top set') {
  await page.goto('/programs/new')
  await chooseWeek(page, 1, 'Heavy', 'Medium volume')
  const bench = await pickExercise(page, 1, 'Bench press')
  await chooseDay(bench, 'Mon')
  await bench.getByLabel('Sets').selectOption(sets)
  await previewAndSave(page, name)
}

/** The card with this heading, such as a day of a program or an exercise of a workout. */
export const cardOf = (page: Page, heading: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name: heading, exact: true }) })

/** Each form has a place for errors, which is empty until there is one. */
export const shownError = (page: Page) => page.getByRole('alert').filter({ hasText: /./ })
