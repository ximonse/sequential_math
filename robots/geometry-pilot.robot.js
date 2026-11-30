import { test, expect } from '@playwright/test'
import { createPupil, login, readServerProfile, readState } from './lib/app.js'
import { createTeacher, openSubTab, openTab, selectOnlyClass, teacherLogin } from './lib/teacher.js'

async function answer(page, id, selectedIds) {
  const choices = page.getByRole('group', { name: 'Svarsalternativ' }).getByRole('button')
  await expect(choices.first()).toBeVisible()
  const { problem } = await readState(page)
  expect(problem.values.geometryTaskId).toBe(id)
  const { options, correctOptionIds } = problem.choiceTask
  for (const selected of selectedIds || correctOptionIds) {
    await choices.nth(options.findIndex(option => option.id === selected)).tap()
  }
  await page.getByRole('button', { name: 'Svara', exact: true }).tap()
  await expect(page.getByText(problem.choiceTask.explanationSv, { exact: true })).toBeVisible()
}

const next = page => page.getByRole('button', { name: 'Nästa fråga', exact: true }).tap()
// Simon 2026-11-29: begreppsmålen startas i träningsmenyn. Framsteg visar bara utfallet.
const openTraining = async page => {
  const toggle = page.getByText('Välj annan träning', { exact: true })
  const box = page.locator('details', { has: toggle })
  if (!(await box.evaluate(el => el.open))) await toggle.tap()
}
const progress = page => page.getByText('Se mina framsteg', { exact: true }).tap()

test('VT pilot connects saved pupil choices, the goal and a targeted teacher assignment', async ({ page, browser, request }, testInfo) => {
  const tag = Math.random().toString(36).slice(2, 8)
  const klass = { classId: 'vt-' + tag, className: 'VT ' + tag }
  const name = 'Pilot ' + tag
  const pupil = await createPupil(request, { ...klass, name, operations: ['addition'] })
  await login(page, pupil)
  await openTraining(page)
  const concepts = page.getByRole('region', { name: 'Begreppsmål i Plana figurer' })
  const results = page.getByRole('region', { name: 'Dina begreppsmål i Plana figurer' })
  await expect(results.getByText(/Grundmålet klarat/)).toHaveCount(0)
  await concepts.getByRole('button', { name: 'Kvadrat – Börja träna' }).tap()
  await answer(page, 'vt-square-start')
  await next(page)
  await answer(page, 'vt-square-sides')
  await next(page)
  await answer(page, 'vt-square-angles')
  await next(page)
  await answer(page, 'vt-square-rotation', ['vt-square-upright'])
  await next(page)
  await answer(page, 'vt-square-size')
  await next(page)
  // A second question where only the upright square is picked, so the teacher sees a pattern.
  await answer(page, 'vt-square-recovery', ['vt-square-large'])
  await expect.poll(async () => (await readServerProfile(request, pupil.studentId))?.recentProblems?.filter(row => row.values?.geometryTaskId?.startsWith('vt-')).length).toBe(6)
  await page.getByRole('button', { name: 'Startsida', exact: true }).tap()
  await openTraining(page)
  await expect(results.getByText('Kvadrat · Grundmålet klarat')).toHaveCount(0)
  await concepts.getByRole('button', { name: 'Cirkel – Börja träna' }).tap()
  await answer(page, 'vt-circle-start')
  await next(page)
  await answer(page, 'vt-circle-distance')
  await next(page)
  await answer(page, 'vt-circle-size')
  await page.getByRole('button', { name: 'Startsida', exact: true }).tap()
  await page.reload()
  await openTraining(page)
  await progress(page)
  await expect(results.getByText('Cirkel · Grundmålet klarat')).toBeVisible()
  await results.screenshot({ path: testInfo.outputPath('pilot-progress.png') })
  await concepts.getByRole('button', { name: 'Cirkel – Sortera blandade figurer' }).tap()
  await answer(page, 'vt-circle-sort')
  await page.screenshot({ path: testInfo.outputPath('pilot-circles.png') })
  await page.getByRole('button', { name: 'Startsida', exact: true }).tap()
  await openTraining(page)
  await concepts.getByRole('button', { name: 'Cirkel – Prova ett nytt exempel' }).tap()
  await answer(page, 'vt-circle-later')
  await expect.poll(async () => (await readServerProfile(request, pupil.studentId))?.recentProblems?.some(row => row.values?.geometryTaskId === 'vt-circle-later')).toBe(true)

  const teacher = await createTeacher(request, { classIds: [klass.classId] })
  const context = await browser.newContext()
  const teacherPage = await context.newPage()
  await teacherLogin(teacherPage, teacher)
  await selectOnlyClass(teacherPage, klass.className)
  await openTab(teacherPage, 'Statistik & stöd')
  await openSubTab(teacherPage, 'Behöver stöd & Resultat')
  await teacherPage.getByText('Cirkel och kvadrat – elevsvar', { exact: true }).click()
  await teacherPage.getByText(new RegExp(name + ' · [0-9]+ svar')).click()
  await expect(teacherPage.getByText(/Valde bara den upprätta kvadraten i 2 olika frågor/)).toBeVisible()
  await teacherPage.getByText(/Fri träning · Fel · Markera alla kvadrater/).first().click()
  await expect(teacherPage.getByRole('list').getByText('Ej vald · Facit', { exact: true })).toBeVisible()
  await teacherPage.screenshot({ path: testInfo.outputPath('pilot-evidence.png') })
  await teacherPage.getByRole('button', { name: 'Dela ut uppföljning om vridna kvadrater' }).click()
  await expect(teacherPage.getByText('Uppföljningen ligger på elevens startsida.')).toBeVisible()
  await page.getByRole('button', { name: 'Startsida', exact: true }).tap()
  await page.reload()
  await expect(page.getByText('Vridna kvadrater – riktad uppföljning', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Starta nästa: Vridna kvadrater – riktad uppföljning', exact: true }).tap()
  await answer(page, 'vt-square-review')
  await next(page)
  await expect(page.getByText(/Vridna kvadrater – riktad uppföljning är klart!/)).toBeVisible()
  await expect.poll(async () => Object.values((await readServerProfile(request, pupil.studentId))?.assignmentProgress || {})
    .some(item => item.assignmentTitle === 'Vridna kvadrater – riktad uppföljning' && item.completedAt > 0)).toBe(true)
  await teacherPage.reload()
  await selectOnlyClass(teacherPage, klass.className)
  await openTab(teacherPage, 'Uppdrag & tickets')
  const row = teacherPage.locator('[data-assignment-row]').filter({ hasText: 'Vridna kvadrater – riktad uppföljning' })
  await row.getByText('Cirkel och kvadrat – elevsvar', { exact: true }).click()
  await expect(row.getByText(/1 svar · Uppdrag genomfört/)).toBeVisible()
  await context.close()
})

test('VT basics assignment resumes in order and records completion independently of a goal', async ({ page, browser, request }) => {
  const tag = Math.random().toString(36).slice(2, 8)
  const klass = { classId: 'vt-basics-' + tag, className: 'VT grunder ' + tag }
  const pupil = await createPupil(request, { ...klass, name: 'Grundmål ' + tag, operations: ['addition'] })
  const teacher = await createTeacher(request, { classIds: [klass.classId] })
  const context = await browser.newContext()
  const teacherPage = await context.newPage()
  await teacherLogin(teacherPage, teacher)
  await selectOnlyClass(teacherPage, klass.className)
  await openTab(teacherPage, 'Uppdrag & tickets')
  await teacherPage.getByRole('button', { name: 'Skapa Plana figurer – grunder' }).click()
  const row = teacherPage.locator('[data-assignment-row]').filter({ hasText: 'Plana figurer – grunder' })
  await row.getByRole('button', { name: /^Aktivera/ }).click()
  await expect(row).toContainText('Aktiv i ' + klass.className)

  await login(page, pupil)
  await page.getByRole('button', { name: 'Starta nästa: Plana figurer – grunder' }).tap()
  await answer(page, 'vt-circle-start')
  await page.reload()
  for (const id of ['vt-square-start', 'vt-circle-distance', 'vt-square-sides', 'vt-square-angles', 'vt-circle-size']) {
    await answer(page, id)
    await next(page)
  }
  await expect(page.getByText(/Plana figurer – grunder är klart!/)).toBeVisible()
  await expect.poll(async () => Object.values((await readServerProfile(request, pupil.studentId))?.assignmentProgress || {})
    .some(item => item.geometryPilot === 'basics-v1' && item.completedAt > 0)).toBe(true)
  await teacherPage.reload()
  await selectOnlyClass(teacherPage, klass.className)
  await openTab(teacherPage, 'Uppdrag & tickets')
  await row.getByText('Cirkel och kvadrat – elevsvar', { exact: true }).click()
  await row.getByText(/6 svar · Uppdrag genomfört/).click()
  await expect(row.getByText('Cirkel – grundmålet klarat · Kvadrat – grundmålet övas')).toBeVisible()
  await context.close()
})

// An incomplete multiple choice answer is not wrong: every figure the pupil picked
// belongs to the concept. Showing the missed one with the same green tick as the
// picked one tells the pupil the answer was right while the goal still counts it
// as insufficient (Simon, 2026-11-28).
test('An incomplete multiple choice answer reads as incomplete, not as right', async ({ page, request }) => {
  const tag = Math.random().toString(36).slice(2, 8)
  const klass = { classId: 'vt-part-' + tag, className: 'VT del ' + tag }
  const pupil = await createPupil(request, { ...klass, name: 'Delsvar ' + tag, operations: ['addition'] })
  await login(page, pupil)
  await openTraining(page)
  const concepts = page.getByRole('region', { name: 'Begreppsmål i Plana figurer' })
  const results = page.getByRole('region', { name: 'Dina begreppsmål i Plana figurer' })
  await concepts.getByRole('button', { name: 'Kvadrat – Börja träna' }).tap()
  for (const id of ['vt-square-start', 'vt-square-sides', 'vt-square-angles']) {
    await answer(page, id)
    await next(page)
  }

  const choices = page.getByRole('group', { name: 'Svarsalternativ' }).getByRole('button')
  const { problem } = await readState(page)
  expect(problem.values.geometryTaskId).toBe('vt-square-rotation')
  const { options, correctOptionIds } = problem.choiceTask
  const [picked, missed] = correctOptionIds
  await choices.nth(options.findIndex(option => option.id === picked)).tap()
  await page.getByRole('button', { name: 'Svara', exact: true }).tap()

  // The pupil picked one of two squares and nothing that is not a square.
  await expect(page.getByText('En rätt, men du missade en.', { exact: true })).toBeVisible()
  // The missed square is pointed out so the pupil can compare the two, but not as
  // a tick: she did not pick it.
  const missedChoice = choices.nth(options.findIndex(option => option.id === missed))
  await expect(missedChoice).not.toHaveAttribute('aria-description', 'Rätt svar')
  await expect(missedChoice).toHaveAttribute('aria-description', 'Hörde också hit')
  await expect(choices.filter({ has: page.locator('[aria-description="Fel svar"]') })).toHaveCount(0)
  for (const option of options) {
    if (option.id === picked) continue
    await expect(choices.nth(options.findIndex(item => item.id === option.id)))
      .not.toHaveAttribute('aria-description', 'Fel svar')
  }

  // The goal still treats it as no evidence, so it stays unfinished.
  await page.getByRole('button', { name: 'Startsida', exact: true }).tap()
  await openTraining(page)
  await expect(results.getByText('Kvadrat · Grundmålet klarat')).toHaveCount(0)
  await expect(concepts.getByRole('button', { name: /^Kvadrat – / })).toBeVisible()
})
