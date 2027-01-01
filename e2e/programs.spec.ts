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

test('keeps an unfinished program until it is saved', async ({ page }) => {
  await page.goto('/programs/new')
  await chooseDay(await pickExercise(page, 1, 'Bench press'), 'Mon')
  await page.reload()
  const name = page.getByRole('combobox', { name: 'Exercise 1' })
  await expect(name).toHaveValue('Bench press')
  await expect(page.getByRole('checkbox', { name: 'Mon' })).toBeChecked()

  await previewAndSave(page, 'Kept')
  await page.goto('/programs/new')
  await expect(name).toHaveValue('')
})

test('says what is missing from a program', async ({ page }) => {
  await page.goto('/programs/new')
  await pickExercise(page, 1, 'Bench press')
  await page.getByRole('button', { name: 'Preview program' }).click()
  await expect(shownError(page)).toContainText('Bench press')
  await expect(page.getByRole('button', { name: 'Save program' })).toBeHidden()
})

test('has to preview a program again after a change', async ({ page }) => {
  await page.goto('/programs/new')
  const bench = await pickExercise(page, 1, 'Bench press')
  await chooseDay(bench, 'Mon')
  await page.getByRole('button', { name: 'Preview program' }).click()
  const save = page.getByRole('button', { name: 'Save program' })
  await expect(save).toBeVisible()
  await chooseDay(bench, 'Tue')
  await expect(save).toBeHidden()
})

test('refuses a name that is taken, and saves under another', async ({ page }) => {
  await saveBenchProgram(page, 'Block')
  await page.goto('/programs/new')
  await chooseDay(await pickExercise(page, 1, 'Bench press'), 'Mon')
  await page.getByRole('button', { name: 'Preview program' }).click()
  await page.getByLabel('Program name').fill('Block')
  await page.getByRole('button', { name: 'Save program' }).click()
  await expect(shownError(page)).toContainText('Block')
  await page.getByLabel('Program name').fill('Block 2')
  await page.getByRole('button', { name: 'Save program' }).click()
  await expect(page.getByRole('heading', { name: 'Block 2' })).toBeVisible()
})

test('makes a new program from a saved one', async ({ page }) => {
  await saveBenchProgram(page, 'First')
  await page.getByText('Change this program').click()
  await page.getByRole('link', { name: 'New program from this one' }).click()
  await expect(page.getByLabel('Week 1 intensity')).toHaveValue('heavy')
  await chooseDay(page.getByRole('article', { name: 'Bench press' }), 'Fri')
  await previewAndSave(page, 'Second')
  await expect(cardOf(page, 'Friday')).toContainText('5 × 3 at 84% of 1RM')

  await page.getByRole('link', { name: 'Programs' }).click()
  await page.getByRole('link', { name: /^First/ }).click()
  await expect(cardOf(page, 'Monday')).toBeVisible()
  await expect(cardOf(page, 'Friday')).toBeHidden()
})

test('renames and deletes a program, and keeps its logs', async ({ page }) => {
  await saveBenchProgram(page, 'Old name', 'Top set of 3')
  await page.getByRole('link', { name: /^Train/ }).click()
  await page.getByLabel('Weight, kg').fill('90')
  await page.getByLabel('RPE').selectOption('8')
  await page.getByRole('button', { name: 'Save top set' }).click()
  await page.getByRole('link', { name: 'Back to the program' }).click()

  await page.getByText('Change this program').click()
  await page.getByLabel('Program name').fill('New name')
  await page.getByRole('button', { name: 'Rename' }).click()
  await expect(page.getByRole('heading', { name: 'New name' })).toBeVisible()

  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Delete program' }).click()
  await expect(page.getByText('No saved programs yet.')).toBeVisible()

  await page.goto('/history?exercise=Bench+press')
  await expect(page.getByText('90 kg × 3 at RPE 8')).toBeVisible()
  await expect(page.getByText('deleted program')).toBeVisible()
})

test('shows kilos from a 1RM, rounded to the smallest weight step', async ({ page }) => {
  await saveBenchProgram(page, 'Kilos', 'Top set of 1')
  await page.getByText('1RMs and weight step').click()
  await page.getByLabel('Smallest weight step').selectOption('2.5 kg')
  await page.getByLabel('Bench press, kg').fill('100')
  await page.getByRole('button', { name: 'Save 1RMs' }).click()
  await expect(page.getByText('Saved.')).toBeVisible()

  const sets = cardOf(page, 'Monday').getByRole('listitem')
  const planned = [
    '1 × 1 top set at RPE 8 (2 reps left), about 92.5 kg (93% of 1RM)',
    '4 × 3 backoff sets, 10% lighter than the top set (about 82.5 kg)',
  ]
  await expect(sets).toHaveText(planned)
  await page.reload()
  await expect(sets).toHaveText(planned)
})
