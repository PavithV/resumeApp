import { expect, test } from './test'

test('fits the screen without scrolling sideways', async ({ page }) => {
  await page.goto('/')
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth
  )
  expect(overflow).toBeLessThanOrEqual(0)
})
