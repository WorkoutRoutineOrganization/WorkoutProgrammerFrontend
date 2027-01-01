import {
  cardOf,
  chooseDay,
  expect,
  pickExercise,
  previewAndSave,
  saveBenchProgram,
  shownError,
  test,
} from './app.ts'

test('logs a volume topset and more dropsets than planned', async ({ page }) => {
  await saveBenchProgram(page, 'Volume', 'Volume topset of 8')
  await expect(cardOf(page, 'Monday').getByRole('listitem')).toHaveText([
    '1 × 8 volume topset at RPE 9 (1 rep left), about 80% of 1RM',
    '5+ × 5 dropsets, same weight as the top set',
  ])

  await page.getByRole('link', { name: /^Train/ }).click()
  await page.getByLabel('Weight, kg').fill('80')
  await page.getByLabel('RPE').selectOption('10')
  await page.getByRole('button', { name: 'Save top set' }).click()
  // At RPE 10, dropsets have half of the reps instead of the planned 5.
  await expect(page.getByText('Now do 5+ × 4 dropsets at 80 kg.')).toBeVisible()
  await page.getByRole('button', { name: 'One more dropset' }).click()
  await page.getByRole('button', { name: 'Save 6 dropsets' }).click()
  await expect(page.getByText('6 dropsets logged')).toBeVisible()
  await page.reload()
  await expect(page.getByText('6 dropsets logged')).toBeVisible()
})

test('corrects a log instead of adding another', async ({ page }) => {
  await saveBenchProgram(page, 'Corrected')
  await page.getByRole('link', { name: /^Train/ }).click()
  await page.getByLabel('Weight, kg').fill('800')
  await page.getByRole('button', { name: 'Save sets' }).click()
  await expect(page.getByText('5 × 3 at 800 kg')).toBeVisible()
  await page.getByRole('button', { name: 'Edit' }).click()
  await page.getByLabel('Weight, kg').fill('80')
  await page.getByRole('button', { name: 'Save sets' }).click()
  await expect(page.getByText('5 × 3 at 80 kg')).toBeVisible()

  await page.goto('/history?exercise=Bench+press')
  const logs = page.getByRole('main').getByRole('listitem')
  await expect(logs).toHaveCount(1)
  await expect(logs).toContainText('5 × 3 at 80 kg')
})

test('shows what was lifted before', async ({ page }) => {
  for (const [name, weight] of [['First', '80'], ['Second', '82.5']]) {
    await saveBenchProgram(page, name)
    await page.getByRole('link', { name: /^Train/ }).click()
    if (name === 'Second') await expect(page.getByText('Earlier: 5 × 3 at 80 kg')).toBeVisible()
    await page.getByLabel('Weight, kg').fill(weight)
    await page.getByRole('button', { name: 'Save sets' }).click()
    await expect(page.getByText(`5 × 3 at ${weight} kg`, { exact: true })).toBeVisible()
  }
})

test("doesn't log a weight that isn't a number", async ({ page }) => {
  await saveBenchProgram(page, 'Typo')
  await page.getByRole('link', { name: /^Train/ }).click()
  await page.getByLabel('Weight, kg').fill('80kg')
  await page.getByRole('button', { name: 'Save sets' }).click()
  await expect(shownError(page)).toContainText('Give the weight as a number')
  await expect(page.getByText('0 of 1 exercises logged')).toBeVisible()
})

test('keeps what was typed when the server is lost', async ({ page, api }) => {
  await saveBenchProgram(page, 'Offline')
  await page.getByRole('link', { name: /^Train/ }).click()
  await page.getByLabel('Weight, kg').fill('80')
  await api.stop()
  await page.getByRole('button', { name: 'Save sets' }).click()
  await expect(shownError(page)).toContainText("Couldn't reach the server.")
  await expect(page.getByLabel('Weight, kg')).toHaveValue('80')

  await api.start()
  await page.getByRole('button', { name: 'Save sets' }).click()
  await expect(page.getByText('5 × 3 at 80 kg')).toBeVisible()
  await expect(shownError(page)).toBeHidden()
})

test('ticks off a mobility drill and undoes it', async ({ page }) => {
  await page.goto('/programs/new')
  await chooseDay(await pickExercise(page, 1, 'Bench press'), 'Mon')
  await page.getByRole('button', { name: 'Ankles' }).click()
  await previewAndSave(page, 'Mobile')
  await page.getByRole('link', { name: /^Train/ }).click()

  const card = cardOf(page, 'Mobility')
  await card.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Undo' }).waitFor()
  await page.reload()
  await card.getByRole('button', { name: 'Undo' }).click()
  await expect(card.getByRole('button', { name: 'Done' })).toBeVisible()
})

test('repeats a week of emerging strategies once it is logged', async ({ page }) => {
  await page.goto('/programs/new')
  await page.getByText('Emerging strategies', { exact: true }).click()
  const bench = await pickExercise(page, 1, 'Bench press')
  await chooseDay(bench, 'Mon')
  await bench.getByLabel('Sets').selectOption('Top set of 3')
  await previewAndSave(page, 'Emerging')

  await page.getByRole('link', { name: /^Train/ }).click()
  await page.getByLabel('Weight, kg').fill('100')
  await page.getByLabel('RPE').selectOption('8')
  await page.getByRole('button', { name: 'Save top set' }).click()
  await page.getByRole('link', { name: 'Back to the program' }).click()
  await page.getByRole('button', { name: 'Repeat the week' }).click()
  await expect(page.getByRole('link', { name: 'Train: week 2, Monday' })).toBeVisible()
})
