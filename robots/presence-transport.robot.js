import { test, expect } from '@playwright/test'
import { answerText, createPupil, login, readServerProfile, readState } from './lib/app.js'
import { createTeacher, openSubTab, openTab, teacherLogin } from './lib/teacher.js'

function watchCheckpoints(page, expectedPage) {
  const events = []
  page.on('request', request => {
    if (new URL(request.url()).pathname !== '/api/me/events' || request.method() !== 'POST') return
    const body = request.postDataJSON()
    for (const event of body.entries || []) {
      if (['presence_checkpoint', 'profile_checkpoint'].includes(event.type)
        && event.payload?.activity?.page === expectedPage) {
        events.push({ event, bytes: new TextEncoder().encode(JSON.stringify(event)).length })
      }
    }
  })
  return events
}

function checkPresence(records) {
  const presence = records.filter(({ event }) => event.type === 'presence_checkpoint')
  expect(presence.length).toBeGreaterThan(0)
  for (const { event, bytes } of presence) {
    expect(Object.keys(event.payload).sort()).toEqual(['activity', 'capturedAt', 'telemetry'])
    expect(bytes).toBeLessThan(2048)
  }
}

async function triggerPresence(page) {
  const before = await page.evaluate(() => document.visibilityState)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect.poll(() => page.evaluate(() => document.visibilityState)).toBe(before)
}

test('Practice presence uses the lightweight event while answers remain saved', async ({ page, request }) => {
  const pupil = await createPupil(request, { name: 'Practice Presence Pupil' })
  const records = watchCheckpoints(page, 'practice')
  await login(page, pupil)
  await page.getByRole('region', { name: 'Fri träning', exact: true }).getByRole('button', { name: 'Fri träning', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/student/${pupil.studentId}/practice`))
  await expect(page.locator('input[placeholder="?"]')).toBeEditable()
  await expect.poll(() => records.length).toBeGreaterThan(0)
  // Let the initial entry checkpoint settle before provoking an independent presence update.
  await page.waitForTimeout(300)
  const initialCount = records.length
  await triggerPresence(page)
  await expect.poll(() => records.length).toBeGreaterThan(initialCount)
  console.log(`practice blur checkpoint ${records[initialCount].event.type} ${records[initialCount].bytes} bytes`)
  expect(records.slice(initialCount).every(({ event }) => event.type === 'presence_checkpoint')).toBe(true)
  checkPresence(records)

  const before = await readServerProfile(request, pupil.studentId)
  await page.locator('input[placeholder="?"]').fill(answerText((await readState(page)).problem))
  await page.getByRole('button', { name: 'Svara', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Nästa', exact: true })).toBeVisible()
  await expect.poll(async () => (await readServerProfile(request, pupil.studentId)).problemLog.length)
    .toBeGreaterThan(before.problemLog.length)
})

test('Ticket presence uses the lightweight event while its answer remains saved', async ({ browser, page, request }) => {
  const tag = Math.random().toString(36).slice(2, 6)
  const klass = { id: `presence-ticket-${tag}`, name: `Närvaro ${tag}` }
  const pupil = await createPupil(request, { name: `Ticket pupil ${tag}`, classId: klass.id, className: klass.name })
  const teacher = await createTeacher(request, { classIds: [klass.id] })
  await teacherLogin(page, teacher)
  await openTab(page, 'Uppdrag & tickets')
  const picker = page.locator('[data-recipient-picker]')
  await picker.getByRole('searchbox', { name: 'Sök elev' }).fill(`Ticket pupil ${tag}`)
  await picker.getByRole('button', { name: new RegExp(`Ticket pupil ${tag}`) }).click()
  await openSubTab(page, 'Tickets')
  await page.getByRole('button', { name: /^Ticket/ }).click()
  await page.getByPlaceholder('Fråga', { exact: true }).fill(`Hur mycket är 6 · 7? ${tag}`)
  await page.getByPlaceholder('Facit / rätt svar').fill('42')
  await page.getByRole('button', { name: 'Spara ticket' }).click()
  await page.getByRole('button', { name: 'Skapa länk' }).first().click()
  await page.getByRole('button', { name: 'Visa på startsida' }).first().click()
  await expect(page.getByText(/Ticket publicerad till startsidan/)).toBeVisible()

  const context = await browser.newContext()
  const studentPage = await context.newPage()
  const records = watchCheckpoints(studentPage, 'ticket')
  await login(studentPage, pupil)
  await studentPage.getByRole('button', { name: 'Öppna ticket', exact: true }).click()
  await expect(studentPage).toHaveURL(/\/ticket\?/)
  await expect(studentPage.getByRole('textbox', { name: 'Ditt svar', exact: true })).toBeVisible()
  await expect.poll(() => records.length).toBeGreaterThan(0)
  await studentPage.waitForTimeout(300)
  const initialCount = records.length
  try {
    await triggerPresence(studentPage)
    await expect.poll(() => records.length).toBeGreaterThan(initialCount)
    console.log(`ticket blur checkpoint ${records[initialCount].event.type} ${records[initialCount].bytes} bytes`)
    expect(records.slice(initialCount).every(({ event }) => event.type === 'presence_checkpoint')).toBe(true)
    checkPresence(records)
    const dispatchId = new URL(studentPage.url()).searchParams.get('ticket')
    await studentPage.getByRole('textbox', { name: 'Ditt svar', exact: true }).fill('42')
    await studentPage.getByRole('button', { name: 'Skicka svar', exact: true }).click()
    await expect.poll(async () => (await readServerProfile(request, pupil.studentId)).ticketResponses
      ?.find(response => response.dispatchId === dispatchId)?.studentAnswer).toBe('42')
  } finally {
    await context.close()
  }
})
