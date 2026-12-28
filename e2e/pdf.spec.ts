import { expect, test, type Page } from './test'
import { restart } from './restart'

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

// Not that of the overview, which is still there for a moment
const status = (page: Page) => page.locator('main > [role=status]')

/** A resume with a name, seen from the overview */
async function start(page: Page, name = 'Ada Beispiel', query = '') {
  await page.goto(`/${query}`)
  await button(page, 'Neuer Lebenslauf').click()
  await page.getByRole('button', { name: /^Persönliche Daten/ }).click()
  await page.getByLabel('Name', { exact: true }).fill(name)
  await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible()
  await button(page, 'Zurück').click()
  await expect(page.getByLabel('Titel')).toBeVisible()
}

const overflow = (page: Page) =>
  page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  )

test('creates a PDF and shows its pages', async ({ page }) => {
  await start(page)
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toHaveText('PDF fertig, 2 Seiten')
  await expect(page.getByText('Vorlage „Pro“')).toBeVisible()
  await expect(page.getByRole('img')).toHaveCount(2)
  const first = page.getByRole('img', { name: 'Seite 1 von 2' })
  await expect(first).toBeVisible()
  expect(await overflow(page)).toBeLessThanOrEqual(0)

  const width = async () => (await first.boundingBox())?.width ?? 0
  const before = await width()
  await button(page, 'Vergrößern').click()
  expect(await width()).toBeGreaterThan(before * 1.9)
  // Only the page moves sideways, not the whole screen
  expect(await overflow(page)).toBeLessThanOrEqual(0)
  const box = await first.boundingBox()
  expect((box?.height ?? 0) / (box?.width ?? 1)).toBeCloseTo(1.414, 1)
  await button(page, 'Ganze Seite').click()
  expect(await width()).toBeCloseTo(before)
})

test('another template needs no new input', async ({ page }) => {
  await start(page)
  await page.getByRole('button', { name: /^Vorlage Pro/ }).click()
  const templates = page.getByRole('list', { name: 'Vorlagen' })
  await expect(templates.getByRole('img')).toHaveCount(12)
  // Every picture is there
  for (const image of await templates.getByRole('img').all()) {
    await expect
      .poll(() =>
        image.evaluate((img) => (img as HTMLImageElement).naturalWidth)
      )
      .toBeGreaterThan(0)
  }
  const pressed = templates.locator('[aria-pressed=true]')
  await expect(pressed).toContainText('Pro')
  await templates.getByRole('button', { name: /Harvard Classic/ }).click()
  await expect(pressed).toHaveCount(1)
  await expect(pressed).toContainText('Harvard Classic')
  expect(await overflow(page)).toBeLessThanOrEqual(0)

  await button(page, 'PDF erstellen').click()
  await expect(page.getByText('Vorlage „Harvard Classic“')).toBeVisible()
  await expect(status(page)).toHaveText('PDF fertig, 2 Seiten')
  await button(page, 'Vorlage wechseln').click()
  await expect(pressed).toContainText('Harvard Classic')

  // Both screens are one step below the overview
  await page.goBack()
  await expect(
    page.getByRole('button', { name: /^Vorlage Harvard Classic/ })
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: /Persönliche Daten Ada Beispiel/ })
  ).toBeVisible()
  await page.goBack()
  await expect(button(page, 'Neuer Lebenslauf')).toBeVisible()
})

test('needs some content first', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Neuer Lebenslauf').click()
  await expect(button(page, 'PDF erstellen')).toBeDisabled()
  await expect(page.getByText('Lebenslauf ist noch leer')).toBeVisible()
})

test('stays blocked while a text is too long', async ({ page }) => {
  await start(page, 'a'.repeat(501))
  await expect(button(page, 'PDF erstellen')).toBeDisabled()
  await expect(page.getByText('zu lang für ein PDF')).toBeVisible()
})

test('can be cancelled and started again', async ({ page }) => {
  await start(page, 'Ada', '?fail=slow')
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toContainText('PDF wird erstellt')
  await expect(page.locator('.progress')).toBeVisible()
  await button(page, 'Abbrechen').click()
  await expect(status(page)).toHaveText('Das PDF ist noch nicht erstellt.')
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toContainText('PDF wird erstellt')
})

test('explains why it failed and offers another attempt', async ({ page }) => {
  await start(page, 'Ada', '?fail=out_of_space')
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toContainText('zu wenig Platz')
  await expect(page.getByText('fake failure')).toBeHidden()
  await page.getByText('Technische Details').click()
  await expect(page.getByText('fake failure')).toBeVisible()
  await button(page, 'Erneut versuchen').click()
  await expect(status(page)).toContainText('zu wenig Platz')
  await expect(button(page, 'Vorlage wechseln')).toBeVisible()
})

test('a page that cannot be drawn does not hide the PDF', async ({ page }) => {
  await start(page, 'Ada', '?fail=pages')
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toHaveText('PDF fertig, 2 Seiten')
  await expect(page.getByText(/kann hier nicht angezeigt/)).toHaveCount(2)
})

test('asks before it leaves out characters', async ({ page }) => {
  await start(page, 'Ada 😀')
  await button(page, 'PDF erstellen').click()
  await expect(page.getByText('Sie fehlen dann im PDF')).toBeVisible()
  const field = page.getByRole('listitem')
  await expect(field).toContainText('Persönliche Daten › Name😀')
  // On a line of its own
  expect(await field.innerText()).toContain('Name\n😀')
  await button(page, 'Persönliche Daten › Name ändern').click()
  await page.getByLabel('Name', { exact: true }).fill('Ada 日')
  await button(page, 'Zurück').click()
  await button(page, 'PDF erstellen').click()
  await expect(page.getByText('Sie fehlen dann im PDF')).toBeVisible()
  await expect(field).toContainText('日')
  await button(page, 'Trotzdem erstellen').click()
  await expect(status(page)).toHaveText('PDF fertig, 2 Seiten')
})

test('leads to a field deep in the resume and back', async ({ page }) => {
  await start(page)
  await page.getByRole('button', { name: /^Kenntnisse Noch/ }).click()
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel('Bereich').fill('Sprachen 😀')
  await button(page, 'Zurück').click()
  await button(page, 'Zurück').click()
  await button(page, 'PDF erstellen').click()
  await page.getByRole('button', { name: /Bereich ändern/ }).click()
  await page.getByLabel('Bereich', { exact: true }).fill('Sprachen')
  await page.goBack()
  // The question is gone, because nothing is missing any more
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toHaveText('PDF fertig, 2 Seiten')
  await page.goBack()
  await expect(page.getByLabel('Titel')).toBeVisible()
  await page.goBack()
  await expect(button(page, 'Neuer Lebenslauf')).toBeVisible()
})

test('a change makes a new PDF, going back and forth does not', async ({
  page
}) => {
  await start(page, 'Ada')
  await button(page, 'PDF erstellen').click()
  const first = page.getByRole('img', { name: 'Seite 1 von 2' })
  const before = await first.getAttribute('src')
  await page.goBack()
  await button(page, 'PDF erstellen').click()
  expect(await first.getAttribute('src')).toBe(before)

  await page.goBack()
  await page.getByRole('button', { name: /^Persönliche Daten/ }).click()
  await page.getByLabel('Name', { exact: true }).fill('Ada Lovelace')
  await button(page, 'Zurück').click()
  await button(page, 'PDF erstellen').click()
  await expect(first).not.toHaveAttribute('src', before ?? '')
})

test('offers a new attempt after a restart', async ({ page }) => {
  await start(page)
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toHaveText('PDF fertig, 2 Seiten')
  await restart(page)
  await expect(status(page)).toHaveText('Das PDF ist noch nicht erstellt.')
  await button(page, 'PDF erstellen').click()
  await expect(status(page)).toHaveText('PDF fertig, 2 Seiten')
  await page.goBack()
  await expect(page.getByLabel('Titel')).toBeVisible()
})

test('the PDF can be saved and shared', async ({ page }) => {
  await start(page)
  await page.getByLabel('Titel').fill('Bewerbung Köln')
  await button(page, 'PDF erstellen').click()
  await expect(button(page, 'PDF speichern')).toBeVisible()

  const saving = page.waitForEvent('download')
  await button(page, 'PDF speichern').click()
  expect((await saving).suggestedFilename()).toBe('Bewerbung Köln.pdf')
  await expect(page.getByText('Gespeichert: Bewerbung Köln.pdf')).toBeVisible()

  const sharing = page.waitForEvent('download')
  await button(page, 'PDF teilen').click()
  expect((await sharing).suggestedFilename()).toBe('shared Bewerbung Köln.pdf')
  await expect(page.getByText('Gespeichert: Bewerbung Köln.pdf')).toBeHidden()
})

test('says why the PDF cannot be saved or shared', async ({ page }) => {
  await start(page, 'Ada Beispiel', '?exchange=out_of_space')
  await button(page, 'PDF erstellen').click()
  await button(page, 'PDF speichern').click()
  await expect(page.getByRole('alert')).toContainText('nicht gespeichert')
  await expect(page.getByRole('alert')).toContainText('kein Platz')
  await button(page, 'PDF teilen').click()
  await expect(page.getByRole('alert')).toContainText('nicht geteilt')
  // The PDF is still there
  await expect(page.getByRole('img')).toHaveCount(2)
})
