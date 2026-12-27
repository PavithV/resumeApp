import type { Page } from '@playwright/test'

/**
 * What Android does with an app in the background: the page and its history
 * are gone, only what was stored is left.
 */
export async function restart(page: Page) {
  await page.goto('about:blank')
  await page.goto('/')
}
