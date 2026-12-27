import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

const items = (page: Page) =>
  page.getByRole('list', { name: 'Lebensläufe' }).getByRole('listitem')

async function importFile(page: Page, name: string, text: string) {
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Importieren' }).click()
  await (
    await chooser
  ).setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) })
}

async function download(page: Page, button: string) {
  const started = page.waitForEvent('download')
  await page.getByRole('button', { name: button }).click()
  const file = await started
  return {
    name: file.suggestedFilename(),
    text: readFileSync(await file.path(), 'utf8')
  }
}

test('a resume can leave the app and come back as a new one', async ({
  page
}) => {
  await page.goto('/')
  await importFile(
    page,
    'Bewerbung Köln.json',
    readFileSync('testdata/resumes/de/demo.json', 'utf8')
  )
  await expect(page.getByText('Importiert: Bewerbung Köln')).toBeVisible()
  await expect(page.getByText('nicht im PDF')).toBeHidden()
  await page
    .getByRole('button', { name: 'Bewerbung Köln', exact: true })
    .click()
  await page.getByLabel('Sprache im PDF').selectOption('Englisch')

  const saved = await download(page, 'JSON speichern')
  expect(saved.name).toBe('Bewerbung Köln.json')
  await expect(page.getByText('Gespeichert: Bewerbung Köln.json')).toBeVisible()
  const shared = await download(page, 'JSON teilen')
  expect(shared.name).toBe('shared Bewerbung Köln.json')
  expect(shared.text).toBe(saved.text)

  await page.getByRole('button', { name: 'Zurück' }).click()
  await importFile(page, saved.name, saved.text)
  await expect(page.getByText('Importiert: Bewerbung Köln 2')).toBeVisible()
  await expect(items(page)).toHaveCount(2)
  await expect(items(page).first()).toContainText('Bewerbung Köln 2')
  await expect(items(page).first()).toContainText('Englisch')
  await page.reload()
  await expect(items(page)).toHaveCount(2)
  await page
    .getByRole('button', { name: 'Bewerbung Köln 2', exact: true })
    .click()
  await expect(
    page.getByRole('button', { name: 'Persönliche Daten' })
  ).toContainText('Jörg Größmann-Weiß')
})

test('says what of a file is not in the PDF', async ({ page }) => {
  await page.goto('/')
  await importFile(
    page,
    'fremd.json',
    JSON.stringify({
      basics: { name: 'Ada', summary: 'S' },
      work: [{ name: 'W', summary: 'one' }],
      volunteer: [{ position: 'P' }],
      unbekannt: 'x'
    })
  )
  const message = page.getByRole('status')
  await expect(message).toContainText('zeigt die App nicht im PDF')
  await expect(message.getByRole('listitem')).toHaveText([
    'Persönliche Daten › Zusammenfassung',
    'Berufserfahrung › Zusammenfassung',
    'Ehrenamt',
    'unbekannt'
  ])
})

test('refuses broken and foreign files and keeps what is there', async ({
  page
}) => {
  await page.goto('/')
  await importFile(page, 'gut.json', '{"basics":{"name":"Ada"}}')
  await expect(items(page)).toHaveCount(1)

  const alert = page.getByRole('alert')
  for (const [text, message] of [
    ['%PDF-1.7', 'beschädigt'],
    ['{"name":"x"}', 'keinen Lebenslauf'],
    [`{"x":"${'x'.repeat(2 * 1024 * 1024)}"}`, 'zu groß']
  ] as const) {
    await importFile(page, 'x.json', text)
    await expect(alert).toContainText(message)
    await expect(alert).toContainText('nichts importiert')
  }

  await importFile(
    page,
    'x.json',
    JSON.stringify({
      work: [{ highlights: 'one' }, {}],
      skills: Array(20).fill({ name: [] })
    })
  )
  await expect(alert.getByRole('listitem').first()).toHaveText(
    'Berufserfahrung › Eintrag 1 › Aufgaben und Erfolge'
  )
  await expect(alert.getByRole('listitem').last()).toHaveText('und 11 weitere')

  await importFile(
    page,
    'x.json',
    JSON.stringify({ work: [{ highlights: ['', 'x'.repeat(5001)] }] })
  )
  await expect(alert).toContainText('zu lang')
  await expect(items(page)).toHaveCount(1)
  await page.reload()
  await expect(items(page)).toHaveCount(1)
})

test('closing a dialog changes nothing', async ({ page }) => {
  await page.goto('/?exchange=cancel')
  const button = page.getByRole('button', { name: 'Importieren' })
  await button.click()
  await expect(button).toBeEnabled()
  await expect(page.getByRole('alert')).toBeHidden()
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await page.getByRole('button', { name: 'JSON speichern' }).click()
  await expect(page.getByText('Gespeichert:')).toBeHidden()
  await expect(page.getByRole('alert')).toBeHidden()
})

test('says why a file cannot be read, saved or shared', async ({ page }) => {
  await page.goto('/?exchange=no_app')
  await page.getByRole('button', { name: 'Importieren' }).click()
  await expect(page.getByRole('alert')).toContainText('fehlt eine App')
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await page.getByRole('button', { name: 'JSON speichern' }).click()
  await expect(page.getByRole('alert')).toContainText('nicht gespeichert')
  await page.getByRole('button', { name: 'JSON teilen' }).click()
  await expect(page.getByRole('alert')).toContainText('nicht geteilt')

  await page.goto('/?exchange=out_of_space')
  await page.getByRole('button', { name: 'JSON speichern' }).click()
  await expect(page.getByRole('alert')).toContainText('kein Platz')
})
