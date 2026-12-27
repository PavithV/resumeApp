import { expect, test } from '@playwright/test'

test('shows the licenses and the privacy text without a network', async ({
  page
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Über die App' }).click()
  await expect(page.getByText('Version 0.1.0')).toBeVisible()
  await expect(page.getByRole('link')).toHaveAttribute(
    'href',
    'https://github.com/PavithV/resumeApp'
  )

  await page.getByRole('button', { name: 'Datenschutz' }).click()
  await expect(
    page.getByText(/^Alles, was du eingibst, bleibt auf deinem Gerät/)
  ).toBeVisible()
  await page.goBack()

  await page.getByRole('button', { name: 'Lizenzen' }).click()
  await page
    .getByText(/^dvipdfmx/)
    .first()
    .click()
  await expect(page.getByText(/Mark A. Wicks/)).toBeVisible()
  await expect(page.getByText('GNU GENERAL PUBLIC LICENSE')).toBeVisible()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await page.getByRole('button', { name: 'Zurück' }).click()
  await expect(
    page.getByRole('button', { name: 'Neuer Lebenslauf' })
  ).toBeVisible()
})

test('says when the licenses cannot be read', async ({ page }) => {
  await page.route('**/licenses.json', (route) => route.abort())
  await page.goto('/#/about/licenses')
  await expect(page.getByRole('alert')).toBeVisible()
})
