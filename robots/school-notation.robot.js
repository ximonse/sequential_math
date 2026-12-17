import { test, expect } from '@playwright/test'
import { createPupil, login, readState, pressKeys, submit } from './lib/app.js'

test('pupil enters a stacked fraction, corrects both fields and submits the original value', async ({ page, request }, info) => {
  await page.setViewportSize({ width: 375, height: 667 })
  const pupil = await createPupil(request, { operations: ['fractions', 'division', 'multiplication'] })
  await login(page, pupil)
  for (const mode of ['division', 'multiplication', 'fractions']) {
    await page.goto('/student/' + pupil.studentId + '/practice?mode=' + mode)
    await expect.poll(async () => (await readState(page)).phase).toBe('answering')
    const card = page.locator('.practice-layout__question')
    if (mode === 'multiplication') await expect(card).toContainText('·')
    else await expect(card.getByRole('math').first()).toBeVisible()
    await expect(card).not.toContainText(/[÷×/]/u)
    await page.screenshot({ path: info.outputPath(mode + '.png') })
  }
  const top = page.getByLabel('Täljare eller heltal')
  const bottom = page.getByLabel('Nämnare, lämna tom för heltal')
  await bottom.click()
  await pressKeys(page, '9')
  await expect(bottom).toHaveValue('9')
  await expect(page.getByRole('button', { name: 'Svara', exact: true })).toBeDisabled()
  await top.click()
  await pressKeys(page, '1')
  expect((await readState(page)).inputValue).toBe('1/9')
  await page.getByRole('button', { name: 'Rensa', exact: true }).click()
  await top.pressSequentially('2/5')
  await expect(bottom).toHaveValue('5')
  await page.getByRole('button', { name: 'Radera', exact: true }).click()
  expect((await readState(page)).inputValue).toBe('2')
  await page.getByRole('button', { name: 'Rensa', exact: true }).click()
  const answer = (await readState(page)).problem.answer.value
  expect((await pressKeys(page, answer)).typed).toBe(true)
  expect((await readState(page)).inputValue).toBe(String(answer))
  await submit(page)
  await expect(page.locator('.practice-heading')).toHaveText('Rätt!')
  await page.screenshot({ path: info.outputPath('facit.png') })
})
