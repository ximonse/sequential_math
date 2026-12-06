import { test, expect } from '@playwright/test'
import { createPupil, readServerProfile } from './lib/app.js'
import { createTeacher, openSubTab, teacherLogin } from './lib/teacher.js'

test('Class detail shows current candidates separately from original error labels and keeps the source untouched', async ({ page, request }, testInfo) => {
  const classId = `shared-evidence-${Math.random().toString(36).slice(2, 8)}`
  const pupil = await createPupil(request, { classId })
  const seeded = await request.post('/__robot/seed-evidence-history', { data: { studentId: pupil.studentId } })
  expect((await seeded.json()).ok).toBe(true)
  const before = await readServerProfile(request, pupil.studentId)
  const teacher = await createTeacher(request, { classIds: [classId] })
  await teacherLogin(page, teacher)
  await page.getByRole('button', { name: /^Statistik & stöd/ }).click()
  await page.getByRole('button', { name: classId, exact: true }).click()
  await openSubTab(page, 'Felmönster i klassen')
  await expect(page.getByRole('heading', { name: 'Felunderlag – klassöversikt', exact: true })).toBeVisible()
  const cell = page.getByRole('button', { name: /nivå 4, visa felunderlag/ })
  await expect(cell).toBeEnabled()
  await cell.click()
  const candidates = page.getByRole('region', { name: 'Aktuella modellkandidater', exact: true })
  await expect(candidates).toContainText('Större minus mindre i varje kolumn: 1 svar')
  await expect(candidates).not.toContainText('historic_first_match')
  await candidates.getByText('Källsvar och regelversion', { exact: true }).click()
  await expect(candidates).toContainText(`evidence-${pupil.studentId}`)
  // The list below names the same answer by the same current explanation, not by its saved label.
  const list = page.getByText(/kunskapsfel på nivå 4/).locator('..')
  await expect(list).toContainText('376')
  await expect(list).toContainText('beräknad förklaring')
  await expect(list).toContainText('Större minus mindre i varje kolumn')
  await expect(list).not.toContainText('historisk kategorimarkering')
  await page.screenshot({ path: testInfo.outputPath('class-detail-list.png'), fullPage: true })
  await candidates.screenshot({ path: testInfo.outputPath('class-current-candidates.png') })
  await page.setViewportSize({ width: 768, height: 1024 })
  await candidates.screenshot({ path: testInfo.outputPath('class-current-candidates-portrait.png') })
  const after = await readServerProfile(request, pupil.studentId)
  expect(after.problemLog).toEqual(before.problemLog)
  expect(after.masteryFacts).toEqual(before.masteryFacts)
})

test('Hiding and restoring a practice slip updates both teacher views without changing the saved answer', async ({ page, request }, testInfo) => {
  const classId = `practice-slip-${Math.random().toString(36).slice(2, 8)}`
  const pupil = await createPupil(request, { classId })
  const subtraction = { operation: 'subtraction', domain: 'arithmetic', skill: 'subtraction', level: 4, problemType: 'subtraction_A' }
  const rows = [
    { ...subtraction, values: { a: 402, b: 178 }, promptText: '402 − 178', studentAnswer: 376, correctAnswer: 224, errorCategory: 'misconception' },
    ...Array.from({ length: 7 }, (_, index) => ({ ...subtraction, values: { a: 510 + index, b: 100 },
      studentAnswer: 410 + index, correctAnswer: 410 + index, errorCategory: 'none' }))
  ]
  const seed = await request.post('/__robot/seed-practice-log', { data: { studentId: pupil.studentId, rows } })
  expect((await seed.json()).ok).toBe(true)
  const before = await readServerProfile(request, pupil.studentId)
  const teacher = await createTeacher(request, { classIds: [classId] })
  await teacherLogin(page, teacher)
  const openPupil = () => page.goto(`/teacher/student/${pupil.studentId}`)
  const openMap = async () => {
    await page.goto('/teacher')
    await page.getByRole('button', { name: /^Statistik & stöd/ }).click()
    const classChoice = page.getByRole('button', { name: classId, exact: true })
    if (await classChoice.getAttribute('aria-pressed') !== 'true') await classChoice.click()
    await openSubTab(page, 'Felmönster i klassen')
  }
  await openPupil()
  const profileCounts = page.getByRole('table').filter({ has: page.getByRole('button', { name: /^Ouppmärksamhet/ }) })
    .getByRole('row').filter({ hasText: /Subtraktion/ }).getByRole('cell')
  await expect(profileCounts.nth(6)).toHaveText('1')
  await expect(profileCounts.nth(7)).toHaveText('0')
  await page.getByRole('button', { name: /Dölj som slarv: 402/ }).click()
  await expect(profileCounts.nth(6)).toHaveText('0')
  await expect(profileCounts.nth(7)).toHaveText('1')
  await expect(profileCounts.nth(2)).toHaveText('8')
  await page.screenshot({ path: testInfo.outputPath('profile-slip-count.png'), fullPage: true })

  await openMap()
  await expect(page.getByText(/Tillgänglig molnhistorik hämtad/)).toBeVisible()
  const cell = page.getByRole('button', { name: /nivå 4, visa felunderlag/ })
  await expect(cell).toBeDisabled()
  await expect(cell).toHaveText('88')
  await page.screenshot({ path: testInfo.outputPath('heatmap-hidden-slip.png'), fullPage: true })

  await openPupil()
  await page.getByText('Dolda som slarv (1)', { exact: true }).click()
  await page.getByRole('button', { name: 'Räkna med igen', exact: true }).click()
  await expect(profileCounts.nth(6)).toHaveText('1')
  await expect(profileCounts.nth(7)).toHaveText('0')
  await openMap()
  await expect(cell).toBeEnabled()
  await cell.click()
  await expect(page.getByRole('region', { name: 'Aktuella modellkandidater', exact: true })).toContainText('Större minus mindre i varje kolumn: 1 svar')
  const after = await readServerProfile(request, pupil.studentId)
  expect(after.problemLog).toEqual(before.problemLog)
  expect(after.recentProblems).toEqual(before.recentProblems)
  expect(after.masteryFacts).toEqual(before.masteryFacts)
})
