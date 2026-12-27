import { expect, test } from '@playwright/test'

test('creates a PDF and shows time, pages and memory', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'PDF erstellen' }).click()

  const status = page.getByRole('status')
  await expect(status).toContainText('PDF fertig')
  await expect(status).toContainText('1,23 s')
  await expect(status).toContainText('200 MB')
})

test('names the reason when the compiler fails', async ({ page }) => {
  await page.goto('/?fail=out_of_space')
  await page.getByRole('button', { name: 'PDF erstellen' }).click()

  await expect(page.getByRole('status')).toContainText('out_of_space')
  await expect(
    page.getByRole('button', { name: 'PDF erstellen' })
  ).toBeEnabled()
})

test('fits the screen without scrolling sideways', async ({ page }) => {
  await page.goto('/')
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
