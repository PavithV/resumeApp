import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from './test'

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

/** Opens every screen once and calls `check` on each of them */
async function everyScreen(page: Page, check: (name: string) => Promise<void>) {
  await page.goto('/')
  // Before that there is nothing on the page
  await expect(button(page, 'Neuer Lebenslauf')).toBeVisible()
  await check('empty list')
  await button(page, 'Neuer Lebenslauf').click()
  await expect(page.getByLabel('Titel')).toBeVisible()
  await check('overview')

  await page.getByRole('button', { name: /^Persönliche Daten/ }).click()
  await page.getByLabel('Name', { exact: true }).fill('Ada Beispiel 🎉')
  await check('personal details')
  await button(page, 'Zurück').click()

  await page.getByRole('button', { name: /^Berufserfahrung Noch/ }).click()
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel('Arbeitgeber').fill('Beispiel GmbH')
  await check('entry')
  await button(page, 'Zurück').click()
  await expect(button(page, 'Eintrag hinzufügen')).toBeVisible()
  await check('section')
  const id = /#\/edit\/\w+/.exec(page.url())?.[0] ?? ''

  await button(page, 'Zurück').click()

  await page.getByRole('button', { name: /^Vorlage / }).click()
  await expect(page.getByRole('list', { name: 'Vorlagen' })).toBeVisible()
  await check('templates')
  await button(page, 'Zurück').click()

  await button(page, 'PDF erstellen').click()
  await expect(button(page, 'Trotzdem erstellen')).toBeVisible()
  await check('missing characters')
  await button(page, 'Trotzdem erstellen').click()
  await expect(page.getByRole('img', { name: 'Seite 2 von 2' })).toBeVisible()
  await check('pdf')
  await button(page, 'Vergrößern').click()
  await check('large pdf')

  await button(page, 'Zurück').click()
  await expect(page.getByLabel('Titel')).toBeVisible()
  await button(page, 'Zurück').click()
  await expect(button(page, 'Neuer Lebenslauf')).toBeVisible()
  await check('list')
  await page.goto(`/${id.replace('edit', 'delete')}`)
  await expect(page.getByRole('dialog')).toBeVisible()
  await check('delete')

  await page.goto('/#/about')
  await expect(page.getByText(/^Version/)).toBeVisible()
  await check('about')
  await page.goto('/#/about/privacy')
  await expect(page.getByText('Kurz gesagt')).toBeVisible()
  await check('privacy')
  await page.goto('/#/about/licenses')
  await page.getByText('CVset for Android').click()
  await expect(page.getByText('GNU GENERAL PUBLIC LICENSE')).toBeVisible()
  await check('licenses')
}

test('axe finds nothing on any screen', async ({ page }) => {
  test.slow()
  await everyScreen(page, async (name) => {
    const { violations } = await new AxeBuilder({ page })
      .options({
        rules: {
          'target-size': { enabled: true },
          // Only advice: a section is an h2 because tablets show it next to
          // the overview, and phones hide that one
          'page-has-heading-one': { enabled: false }
        }
      })
      .analyze()
    expect
      .soft(
        violations.map(({ id, nodes }) => [id, ...nodes.map((n) => n.html)]),
        name
      )
      .toEqual([])
  })
})

/** Android enlarges the text of a WebView up to 200 % */
test('nothing is cut off with large text', async ({ page }) => {
  await everyScreen(page, async (name) => {
    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
    expect.soft(overflow, name).toBeLessThanOrEqual(0)
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
    })
  })
})
