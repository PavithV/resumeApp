import { expect, test } from '@playwright/test'

test.describe('on an English device', () => {
  test.use({ locale: 'en-US' })

  test('the app and new resumes are English', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByText('You have no resumes yet.')).toBeVisible()
    await page.getByRole('button', { name: 'New resume' }).click()
    await expect(page.getByLabel('Title')).toHaveValue('Resume')
    await expect(page.getByLabel('Language of the PDF')).toHaveValue('en')
    await page.getByRole('button', { name: 'Work experience' }).first().click()
    await page.getByRole('button', { name: 'Add entry' }).click()
    await page.getByLabel('Employer').fill('Example Ltd')
    await expect(page.getByText('Saved', { exact: true })).toBeVisible()
    await expect(page.locator('main')).not.toContainText(/[äöüß]/)
  })
})

test.describe('on a device with another language', () => {
  test.use({ locale: 'fr-FR' })

  test('the app is English', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'New resume' })).toBeVisible()
  })
})

test('the PDF has its own language', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Neuer Lebenslauf' }).click()
  await page.getByLabel('Sprache im PDF').selectOption('Englisch')
  await page.getByRole('button', { name: 'Berufserfahrung' }).first().click()
  await page.getByRole('button', { name: 'Eintrag hinzufügen' }).click()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(page.getByLabel('Überschrift im PDF')).toHaveAttribute(
    'placeholder',
    'Experience'
  )
})
