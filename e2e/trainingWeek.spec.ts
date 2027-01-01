import {
  cardOf,
  chooseDay,
  chooseWeek,
  expect,
  pickExercise,
  previewAndSave,
  test,
} from './app.ts'

// The expected sets, reps and percentages come from the tables in the API's README.
test('creates, saves and logs a program', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('No saved programs yet.')).toBeVisible()
  await page.getByRole('link', { name: 'New program' }).click()

  await chooseWeek(page, 1, 'Heavy', 'Medium volume')
  await page.getByRole('button', { name: 'Add week' }).click()
  await chooseWeek(page, 2, 'Light', 'High volume')
  const bench = await pickExercise(page, 1, 'Bench press')
  await chooseDay(bench, 'Mon')
  await chooseDay(bench, 'Thu')
  await bench
    .getByRole('group', { name: 'Monday' })
    .getByLabel('Sets')
    .selectOption('Auto top set, from the week')
  await page.getByRole('button', { name: 'Add exercise' }).click()
  await chooseDay(await pickExercise(page, 2, 'Barbell curl'), 'Mon')
  await previewAndSave(page, 'Winter block')

  await test.step('shows the planned sets', async () => {
    const monday = cardOf(page, 'Monday').getByRole('listitem')
    await expect(monday).toHaveText([
      '1 × 1 top set at RPE 8 (2 reps left), about 93% of 1RM',
      '4 × 3 backoff sets, 10% lighter than the top set',
      '3 × 8–20 with 1–3 reps left',
    ])
    const thursday = cardOf(page, 'Thursday').getByRole('listitem')
    await expect(thursday).toHaveText(['5 × 3 at 84% of 1RM'])

    await page.getByRole('button', { name: 'Week 2', exact: true }).click()
    // Light weeks have no top set.
    await expect(monday).toHaveText(['4 × 8–12 with 1–3 reps left', '4 × 8–20 with 1–3 reps left'])
  })

  await test.step('logs a top set and its backoff sets', async () => {
    await page.getByRole('link', { name: 'Train: week 1, Monday' }).click()
    await page.getByLabel('Date').fill('2026-12-28')
    const card = cardOf(page, 'Bench press')
    await card.getByLabel('Weight, kg').fill('102,5')
    await card.getByLabel('RPE').selectOption('8.5')
    await card.getByRole('button', { name: 'Save top set' }).click()
    await expect(card).toContainText('102.5 kg × 1 at RPE 8.5')
    // 10% less is 92.25 kg, rounded to the smallest weight step of 0.5 kg.
    await expect(card).toContainText('Now do 4 × 3 backoff sets at about 92.5 kg, 10% lighter.')
    await card.getByRole('button', { name: 'One backoff set fewer' }).click()
    await card.getByRole('button', { name: 'Save 3 backoff sets' }).click()
    await expect(card.getByText('3 backoff sets logged')).toBeVisible()
    await expect(page.getByText('1 of 2 exercises logged')).toBeVisible()
  })

  await test.step('logs regular sets', async () => {
    const card = cardOf(page, 'Barbell curl')
    await card.getByLabel('Weight, kg').fill('30')
    await card.getByLabel('Reps per set').fill('12')
    await card.getByRole('button', { name: 'One more set' }).click()
    await card.getByText('Last set (optional)').click()
    await card.getByLabel('Reps, if different').fill('10')
    await card.getByLabel('RPE').selectOption('9')
    await card.getByRole('button', { name: 'Save sets' }).click()
    await expect(card).toContainText('4 × 12 at 30 kg, last set 10 reps, RPE 9')
    await expect(page.getByText('2 of 2 exercises logged')).toBeVisible()
  })

  await test.step('still has the logs after a reload', async () => {
    await page.reload()
    await expect(page.getByLabel('Date')).toHaveValue('2026-12-28')
    await expect(cardOf(page, 'Bench press')).toContainText('3 backoff sets logged')
    await expect(cardOf(page, 'Barbell curl')).toContainText('4 × 12 at 30 kg')
  })

  await test.step('goes on with the next workout', async () => {
    await page.getByRole('link', { name: 'Back to the program' }).click()
    await expect(page.getByRole('link', { name: /^Log Monday/ })).toHaveText('Logged')
    await expect(page.getByRole('link', { name: 'Train: week 1, Thursday' })).toBeVisible()
  })

  await test.step('shows the logs in the history', async () => {
    await page.getByRole('link', { name: 'History' }).click()
    await page.getByRole('button', { name: 'Bench press' }).click()
    const logs = page.getByRole('main').getByRole('listitem')
    await expect(logs).toHaveCount(1)
    await expect(logs).toContainText('102.5 kg × 1 at RPE 8.5, then 3 backoff sets')
    await expect(logs).toContainText('28 Dec 2026, Winter block, week 1 Mon')
    await page.getByLabel('Exercise', { exact: true }).fill('barbell curl')
    await page.getByRole('button', { name: 'Show' }).click()
    await expect(logs).toContainText('4 × 12 at 30 kg, last set 10 reps, RPE 9')
    await expect(logs).toContainText('28 Dec 2026, Winter block, week 1 Mon')
  })
})
