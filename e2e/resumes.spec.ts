import { expect, test, type Page } from './test'
import { restart } from './restart'

const items = (page: Page) =>
  page.getByRole('list', { name: 'Lebensläufe' }).getByRole('listitem')

async function create(page: Page, title: string) {
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await page.getByLabel('Titel').fill(title)
  await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
}

test('creates a resume that is still there after a restart', async ({
  page
}) => {
  await page.goto('/')
  await expect(page.getByText('noch keinen Lebenslauf')).toBeVisible()
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await expect(page.getByLabel('Titel')).toHaveValue('Lebenslauf')
  await page.getByLabel('Titel').fill('Bewerbung Grüße & Söhne')
  await page.getByLabel('Sprache im PDF').selectOption('Englisch')
  await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible()

  await restart(page)
  await expect(page.getByLabel('Titel')).toHaveValue('Bewerbung Grüße & Söhne')
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(items(page)).toHaveCount(1)
  await expect(items(page)).toContainText('Bewerbung Grüße & Söhne')
  await expect(items(page)).toContainText('Englisch, geändert am')
  await page
    .getByRole('button', { name: 'Bewerbung Grüße & Söhne', exact: true })
    .click()
  await expect(page.getByLabel('Titel')).toHaveValue('Bewerbung Grüße & Söhne')
})

test('opens a resume with a tap on any part of its line', async ({ page }) => {
  await page.goto('/')
  await create(page, 'Bewerbung')
  // A plain click, because the details are below the button
  const box = await items(page).getByText('geändert am').boundingBox()
  await page.mouse.click((box?.x ?? 0) + 4, (box?.y ?? 0) + 4)
  await expect(page.getByLabel('Titel')).toHaveValue('Bewerbung')
})

test('saves at once when the app goes to the background', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible()
  // Without timers only the event can save
  await page.evaluate(() => {
    window.setTimeout = (() => 0) as unknown as typeof setTimeout
  })
  await page.getByLabel('Titel').fill('Unterwegs')
  await expect(page.getByText('Noch nicht gespeichert')).toBeVisible()

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByText('Gespeichert', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Titel')).toHaveValue('Unterwegs')
})

test('shows above the keyboard whether the input is saved', async ({
  page
}) => {
  // What a small phone leaves free while the keyboard is open
  await page.setViewportSize({ width: 320, height: 380 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await page.getByLabel('Titel').fill('Klein')
  await expect(page.getByLabel('Titel')).toBeInViewport()
  await expect(page.getByText('Gespeichert', { exact: true })).toBeInViewport({
    ratio: 1
  })
})

test('duplicates a resume', async ({ page }) => {
  await page.goto('/')
  await create(page, 'Original')
  await page.getByRole('button', { name: 'Original duplizieren' }).click()
  await expect(items(page)).toHaveCount(2)
  await expect(items(page).first()).toContainText('Original (Kopie)')
  await page.reload()
  await expect(items(page)).toHaveCount(2)
})

test('deletes only after a confirmation', async ({ page }) => {
  await page.goto('/')
  await create(page, 'Alt')
  const dialog = page.getByRole('dialog')
  const ask = page.getByRole('button', { name: 'Alt löschen' })

  await ask.click()
  await expect(dialog).toContainText('„Alt“ löschen?')
  await dialog.getByRole('button', { name: 'Abbrechen' }).click()
  await expect(dialog).toBeHidden()

  await ask.click()
  await expect(dialog).toBeVisible()
  await page.goBack()
  await expect(dialog).toBeHidden()

  await ask.click()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(items(page)).toHaveCount(1)

  await ask.click()
  await dialog.getByRole('button', { name: 'Löschen' }).click()
  await expect(items(page)).toHaveCount(0)
  await expect(dialog).toBeHidden()
  await page.reload()
  await expect(page.getByText('noch keinen Lebenslauf')).toBeVisible()
})

test('says when saving fails and keeps the input', async ({ page }) => {
  await page.goto('/?storage=write')
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await page.getByLabel('Titel').fill('Voll')
  await expect(page.getByRole('alert')).toContainText('kein Platz mehr')
  await expect(page.getByText('Noch nicht gespeichert')).toBeVisible()
  await page.getByRole('button', { name: 'Erneut versuchen' }).click()
  await expect(page.getByLabel('Titel')).toHaveValue('Voll')
  await expect(page.getByRole('alert')).toBeVisible()
})

test('says when the resumes cannot be loaded', async ({ page }) => {
  await page.goto('/?storage=readAll')
  await expect(page.getByRole('alert')).toContainText('nicht geladen')
  await expect(
    page.getByRole('button', { name: 'Erneut versuchen' })
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Neuer Lebenslauf' })
  ).toBeHidden()
})

test('shows files it cannot read and long titles without breaking', async ({
  page
}) => {
  await page.goto('/')
  await create(page, 'Donaudampfschifffahrtsgesellschaft'.repeat(3))
  await page.evaluate(() => {
    localStorage.setItem('resume/bad', '{"schemaVersion":1,')
    localStorage.setItem('resume/new', '{"schemaVersion":99}')
  })
  await page.reload()
  await expect(items(page)).toHaveCount(3)
  await expect(items(page).nth(1)).toContainText('beschädigt')
  await expect(items(page).nth(2)).toContainText('neueren Version')
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)

  await page
    .getByRole('button', { name: 'Nicht lesbaren Lebenslauf löschen' })
    .first()
    .click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Löschen' })
    .click()
  await expect(items(page)).toHaveCount(2)
})
