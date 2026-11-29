// Robot 7: the teacher creates assignments the way teachers do and pupils
// reach them by link or by "Aktivera för alla". Every task must stay inside
// the teacher's frame (D3), whether the pupil answers right or wrong.
import { test, expect } from '@playwright/test'
import { createPupil, login, next, waitForTask } from './lib/app.js'
import { createFindings } from './lib/findings.js'
import { answerTasks } from './lib/session.js'
import { taskLabel, taskLevel, taskOperation } from './lib/checks.js'
import { createTeacher, openTab, selectOnlyClass, teacherLogin, createOperationAssignment } from './lib/teacher.js'

function toBase64Url(text) {
  return Buffer.from(text, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

async function setupClass(request, operations = ['addition', 'subtraction', 'multiplication', 'division']) {
  const tag = Math.random().toString(36).slice(2, 6)
  const klass = { id: `klass-u-${tag}`, name: `Uppdrag ${tag}` }
  // Pupils first: the teacher's class picker lists classes that have pupils.
  const pupils = {}
  for (const name of ['Stark', 'Kämpar', 'Elev']) pupils[name] = await createPupil(request, { name: `${name} ${tag}`, classId: klass.id, className: klass.name, operations })
  const teacher = await createTeacher(request, { classIds: [klass.id] })
  return { klass, pupil: async name => pupils[name], teacher }
}

// Creates a preset in the teacher view and returns the link the teacher copies.
async function createPresetLink(browser, teacher, klass, presetLabel, workspaces = null) {
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  await teacherLogin(page, teacher)
  await selectOnlyClass(page, klass.name)
  await openTab(page, 'Uppdrag & tickets')
  if (workspaces) {
    await page.getByRole('checkbox', { name: 'Räknehäfte', exact: true }).setChecked(workspaces.notebook)
    await page.getByRole('checkbox', { name: 'Rityta', exact: true }).setChecked(workspaces.drawing)
  }
  // De fyra raknesatten ligger i modulen Rakneuppdrag; ovriga domaner har egna knappar.
  if (['Addition', 'Subtraktion', 'Multiplikation', 'Division'].includes(presetLabel)) {
    await createOperationAssignment(page, [presetLabel])
  } else {
    await page.getByRole('button', { name: presetLabel, exact: true }).click()
  }
  await page.waitForTimeout(500)
  const row = page.locator('div.rounded.border', { hasText: 'asg_' }).first()
  const title = (await row.locator('p.font-medium').innerText()).trim()
  await row.getByRole('button', { name: 'Kopiera länk', exact: true }).click()
  await page.waitForTimeout(300)
  const link = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '')
  return { context, page, link, title, row }
}

// Opens a link as a pupil on their own device and logs in.
async function openAsPupil(browser, link, pupil) {
  const context = await browser.newContext()
  const page = await context.newPage()
  const url = new URL(link)
  await page.goto(`${url.pathname}${url.search}`)
  await page.getByPlaceholder(/Gul Fyr Katt/).fill(pupil.loginCode)
  await page.locator('#pilotPin').fill(pupil.pin)
  await page.getByRole('button', { name: 'Logga in', exact: true }).click()
  await page.waitForURL(/\/student\//)
  return { context, page }
}

function checkFrame(findings, log, frame) {
  for (const entry of log) {
    if (!frame.types.includes(entry.op) && !frame.types.includes(entry.type)) findings.add('R1', `Uppdraget "${frame.title}" gav ett räknesätt utanför uppdraget`, { uppgift: entry.key, fick: entry.op, uppdrag: frame.types.join(',') })
    if (Number.isFinite(entry.level) && (entry.level < frame.min || entry.level > frame.max)) findings.add('R1', `Uppdraget "${frame.title}" gav en nivå utanför lärarens ram`, { uppgift: entry.key, nivå: entry.level, ram: `${frame.min}–${frame.max}`, svaratRätt: entry.correct, syfte: entry.purpose })
  }
}

const PRESETS = [
  // target: the preset's number of tasks, after which the assignment ends.
  { label: 'Subtraktion', types: ['subtraction'], min: 1, max: 12, target: 8 },
  { label: 'Multiplikation', types: ['multiplication'], min: 1, max: 12, target: 8 },
  { label: 'Bråk', types: ['fractions'], min: 1, max: 12, target: 15 },
  { label: 'Talpar', types: ['number_bonds'], min: 1, max: 12, target: 20 },
  { label: 'Dubblor', types: ['doubles'], min: 1, max: 12, target: 20 }
]

test('Teacher workspace choices reach the pupil and folding preserves notebook work without diagnostic writes', async ({ browser, request }) => {
  const { klass, pupil, teacher } = await setupClass(request)
  const side = await createPresetLink(browser, teacher, klass, 'Addition', { notebook: true, drawing: false })
  const kid = await pupil('Elev')
  const student = await openAsPupil(browser, side.link, kid)
  const page = student.page
  const diagnosticWrites = []
  page.on('request', request => { if (request.url().includes('diagnostic') && request.method() !== 'GET') diagnosticWrites.push(request.url()) })
  await expect(page.getByRole('button', { name: 'Visa rityta', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Visa räknehäfte', exact: true }).click()
  // The notebook opens over the page with the question and the same answer box above the grid.
  const sheet = page.getByRole('dialog', { name: 'Räknehäfte', exact: true })
  await expect(sheet.locator('.practice-layout__question')).toBeVisible()
  await expect(sheet.locator('input[placeholder="?"]')).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Svara', exact: true })).toBeVisible()
  await expect(sheet.locator('.practice-layout__keypad')).toBeHidden()
  const notebook = page.locator('.diagnostic-prototype')
  // Practice starts with six rows; the plus under the grid adds one more.
  await expect(notebook.locator('.diagnostic-grid .diagnostic-cell')).toHaveCount(72)
  await notebook.getByRole('button', { name: 'Lägg till en rad', exact: true }).click()
  await expect(notebook.locator('.diagnostic-grid .diagnostic-cell')).toHaveCount(84)
  const input = notebook.locator('[data-cell="0:0"]')
  await input.click()
  await notebook.getByRole('button', { name: 'Skriv 8', exact: true }).click()
  await expect(notebook.locator('.diagnostic-cell__digit--main').first()).toHaveText('8')
  await expect(notebook.getByRole('button', { name: 'Lämna in svaren' })).toHaveCount(0)
  await expect(notebook.getByRole('textbox', { name: 'Mitt svar', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Dölj räknehäfte', exact: true }).click()
  await expect(notebook).not.toBeVisible()
  await page.getByRole('button', { name: 'Visa räknehäfte', exact: true }).click()
  await expect(notebook.locator('.diagnostic-cell__digit--main').first()).toHaveText('8')
  // Tapping the answer box lets the notebook keypad write the answer; tapping a cell hands it back.
  const answerBox = sheet.locator('input[placeholder="?"]')
  await answerBox.click()
  await notebook.getByRole('button', { name: 'Skriv 4', exact: true }).click()
  await notebook.getByRole('button', { name: 'Skriv 2', exact: true }).click()
  await expect(answerBox).toHaveValue('42')
  await notebook.locator('[data-cell="0:1"]').click()
  await notebook.getByRole('button', { name: 'Skriv 5', exact: true }).click()
  await expect(notebook.locator('.diagnostic-cell__digit--main').nth(1)).toHaveText('5')
  await expect(answerBox).toHaveValue('42')
  await page.setViewportSize({ width: 820, height: 1180 })
  await page.screenshot({ path: 'test-results/practice-notebook-ipad.png', fullPage: true })
  expect(diagnosticWrites).toEqual([])
  await sheet.getByRole('button', { name: 'Dölj räknehäfte', exact: true }).click()
  await expect(page.locator('input[placeholder="?"]')).toHaveValue('42')
  // The next question starts with an empty notebook.
  await page.getByRole('button', { name: 'Svara', exact: true }).click()
  await page.getByRole('button', { name: 'Nästa', exact: true }).click()
  await page.getByRole('button', { name: 'Visa räknehäfte', exact: true }).click()
  await expect(notebook.locator('.diagnostic-cell__digit--main')).toHaveCount(0)
  await expect(notebook.locator('.diagnostic-grid .diagnostic-cell')).toHaveCount(72)
  await student.context.close()
  await side.row.getByRole('button', { name: 'Aktivera', exact: true }).click()
  const classContext = await browser.newContext()
  const classPage = await classContext.newPage()
  await login(classPage, await pupil('Stark'))
  await classPage.getByRole('button', { name: /^Starta nästa:/ }).click()
  await expect(classPage.getByRole('button', { name: 'Visa räknehäfte', exact: true })).toBeVisible()
  await expect(classPage.getByRole('button', { name: 'Visa rityta', exact: true })).toHaveCount(0)
  await classContext.close()
  await side.context.close()
})

test('Custom math assignment keeps teacher workspace choices in its shared link', async ({ browser, request }) => {
  const { klass, pupil, teacher } = await setupClass(request)
  const context = await browser.newContext({ permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  await teacherLogin(page, teacher)
  await selectOnlyClass(page, klass.name)
  await openTab(page, 'Uppdrag & tickets')
  await page.getByRole('checkbox', { name: 'Räknehäfte', exact: true }).check()
  await page.getByRole('checkbox', { name: 'Rityta', exact: true }).uncheck()
  await page.getByRole('button', { name: 'Skapa egna', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('checkbox', { name: 'Räknehäfte', exact: true })).toBeChecked()
  await expect(dialog.getByRole('checkbox', { name: 'Rityta', exact: true })).not.toBeChecked()
  await dialog.getByPlaceholder('t.ex. Lilla plus, Division 1-5').fill('Robot egen med räknehäfte')
  await dialog.getByRole('button', { name: 'Skapa övning', exact: true }).click()
  const row = page.locator('div.rounded.border', { hasText: 'asg_' }).first()
  await expect(row).toContainText('Arbetsytor: räknehäfte')
  await row.getByRole('button', { name: 'Kopiera länk', exact: true }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  const student = await openAsPupil(browser, link, await pupil('Elev'))
  await expect(student.page.getByRole('button', { name: 'Visa räknehäfte', exact: true })).toBeVisible()
  await expect(student.page.getByRole('button', { name: 'Visa rityta', exact: true })).toHaveCount(0)
  await student.context.close()
  await context.close()
})

for (const preset of PRESETS) {
  test(`Uppdrag via länk: ${preset.label}, rätt och fel`, async ({ browser, request }, testInfo) => {
    test.setTimeout(5 * 60 * 1000)
    const findings = createFindings(testInfo)
    const { klass, pupil, teacher } = await setupClass(request, ['addition', 'subtraction', 'multiplication', 'division', 'fractions', 'number_bonds', 'doubles'])
    const teacherSide = await createPresetLink(browser, teacher, klass, preset.label)
    if (!teacherSide.link) {
      findings.add('R3', 'Kopiera länk gav ingen länk', { uppdrag: preset.label })
    } else {
      const title = teacherSide.title
      const range = title.match(/nivå (\d+)-(\d+)/)
      const frame = { title, types: preset.types, min: range ? Number(range[1]) : preset.min, max: range ? Number(range[2]) : preset.max }
      for (const [who, strategy] of [['Stark', 'correct'], ['Kämpar', 'wrong']]) {
        const kid = await pupil(who)
        const { context, page } = await openAsPupil(browser, teacherSide.link, kid)
        if (!/\/practice/.test(page.url())) findings.add('R1', 'Uppdragslänken ledde inte in i uppdraget efter inloggning', { uppdrag: title, url: page.url() })
        else {
          // Every assignment stops at its number of tasks with a finish screen.
          const log = await answerTasks(page, findings, { count: preset.target, choice: {}, strategy, onLeave: async () => false })
          await next(page)
          const levelUp = page.getByRole('button', { name: 'Fortsätt', exact: true })
          if (await levelUp.isVisible().catch(() => false)) await levelUp.click()
          await expect(page.getByText(/är klart!|Övningen är klar/).first()).toBeVisible({ timeout: 8000 })
            .catch(() => findings.add('R3', 'Uppdraget avslutades inte vid sitt antal uppgifter', { uppdrag: title, svar: log.length }))
          checkFrame(findings, log, frame)
          findings.stat(`${who}`, `${log.length} svar, nivåer ${[...new Set(log.map(e => e.level))].join(',')}`)
        }
        await context.close()
      }
    }
    await teacherSide.context.close()
    await findings.attach()
    expect.soft(findings.items.map(f => `${f.rule}: ${f.message}`)).toEqual([])
  })
}

test('Låst uppdrag: exakt en nivå håller även när eleven fastnar', async ({ browser, request }, testInfo) => {
  test.setTimeout(5 * 60 * 1000)
  const findings = createFindings(testInfo)
  const { klass, pupil, teacher } = await setupClass(request)
  const teacherSide = await createPresetLink(browser, teacher, klass, 'Addition')
  const classToken = new URL(teacherSide.link || 'http://x/').searchParams.get('class')
  await teacherSide.context.close()
  const locked = { v: 1, id: `asg_robot_${Date.now()}`, kind: 'standard', title: 'Addition nivå 4 (låst)', problemTypes: ['addition'], minLevel: 4, maxLevel: 4, targetCount: 15, ncmCodes: [], ncmAbilityTags: [], createdAt: Date.now() }
  const link = `http://localhost/?class=${classToken}&assignment=${locked.id}&assignment_payload=${toBase64Url(JSON.stringify(locked))}`
  for (const [who, strategy] of [['Stark', 'correct'], ['Kämpar', 'wrong']]) {
    const { context, page } = await openAsPupil(browser, link, await pupil(who))
    const log = await answerTasks(page, findings, { count: locked.targetCount, choice: {}, strategy, onLeave: async () => false })
    checkFrame(findings, log, { title: locked.title, types: ['addition'], min: 4, max: 4 })
    findings.stat(who, `${log.length} svar, nivåer ${[...new Set(log.map(e => e.level))].join(',')}`)
    await context.close()
  }
  await findings.attach()
  expect.soft(findings.items.map(f => `${f.rule}: ${f.message}`)).toEqual([])
})

test('Aktivera för alla: uppdraget når elevernas egna enheter', async ({ browser, request }, testInfo) => {
  const findings = createFindings(testInfo)
  const { klass, pupil, teacher } = await setupClass(request)
  const teacherSide = await createPresetLink(browser, teacher, klass, 'Subtraktion')
  await teacherSide.row.getByRole('button', { name: 'Aktivera', exact: true }).click()
  await teacherSide.page.waitForTimeout(1500)
  const shownActive = await teacherSide.row.locator('p', { hasText: /^(Aktiv i|Inte aktiv)/ }).innerText()
  const kid = await pupil('Elev')
  const context = await browser.newContext()
  const page = await context.newPage()
  await login(page, kid)
  await page.waitForTimeout(800)
  const card = await page.locator('body').innerText()
  if (!card.includes(teacherSide.title)) {
    findings.add('R1', 'Ett uppdrag som läraren aktiverat för alla syns inte hos eleven', { lärarvyn: shownActive, elevensKort: card.replace(/\s+/g, ' ').slice(0, 120) })
  } else {
    await page.getByRole('button', { name: `Starta nästa: ${teacherSide.title}`, exact: true }).click()
    await page.waitForURL(/\/practice/)
    const { state } = await waitForTask(page)
    if (taskOperation(state.problem) !== 'subtraction') findings.add('R1', 'Det aktiverade uppdraget startade något annat än uppdraget', { uppgift: taskLabel(state.problem), nivå: taskLevel(state.problem) })
    // And back: clearing it must remove it from the pupil's device.
    await teacherSide.row.getByRole('button', { name: 'Avaktivera', exact: true }).click()
    await teacherSide.page.waitForTimeout(1500)
    await page.goto(`/student/${kid.studentId}`)
    await page.waitForTimeout(1500)
    const after = await page.locator('body').innerText()
    if (after.includes(teacherSide.title)) findings.add('R1', 'Ett uppdrag som läraren rensat finns kvar hos eleven', { elevensKort: after.replace(/\s+/g, ' ').slice(0, 120) })
  }
  if (/asg_\d/.test(shownActive)) findings.add('T1', 'Lärarvyn visar uppdragets interna id i stället för namnet', { text: shownActive })
  await context.close()
  await teacherSide.context.close()
  await findings.attach()
  expect.soft(findings.items.map(f => `${f.rule}: ${f.message}`)).toEqual([])
})
