import { expect, test, type Page } from './test'

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

const createPdf = (page: Page) => button(page, 'PDF erstellen')

async function newResume(page: Page) {
  await page.goto('/')
  await button(page, 'Neuer Lebenslauf').click()
  await expect(page.getByLabel('Titel')).toBeVisible()
}

/** Names of the buttons and inputs that something else covers */
const covered = (page: Page) =>
  page.evaluate(async () => {
    const names: string[] = []
    const all = [
      ...document.querySelectorAll<HTMLElement>('button, input, select')
    ].filter((element) => element.offsetParent)
    for (const element of all) {
      // The browser scrolls to what gets the focus, just as with a keyboard
      element.focus()
      // but a button that is disabled cannot get it
      element.scrollIntoView({ block: 'nearest' })
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const { left, right, top, bottom } = element.getBoundingClientRect()
      const isFree = [top + 6, (top + bottom) / 2, bottom - 6].every((y) => {
        const hit = document.elementFromPoint((left + right) / 2, y)
        // The text of a label belongs to its input
        return hit && (element.contains(hit) || hit.contains(element))
      })
      if (!isFree) {
        names.push(element.getAttribute('aria-label') ?? element.innerText)
      }
    }
    return { count: all.length, names }
  })

const scrollToEnd = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight)
  })

for (const [width, height] of [
  [320, 380],
  [320, 568],
  [390, 844]
] as const) {
  test(`the bar for the PDF covers nothing at ${width} x ${height}`, async ({
    page
  }) => {
    await page.setViewportSize({ width, height })
    await newResume(page)
    const { count, names } = await covered(page)
    expect(count).toBeGreaterThan(10)
    expect(names).toEqual([])

    // The last button above it can be seen as well
    await scrollToEnd(page)
    const last = await button(page, 'JSON teilen').boundingBox()
    const bar = await page.locator('.actions').boundingBox()
    expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(
      bar?.y ?? 0
    )
    await expect(createPdf(page)).toBeInViewport({ ratio: 1 })
  })
}

test('the button for the PDF stays in view, but not above a keyboard', async ({
  page
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await newResume(page)
  await expect(createPdf(page)).toBeInViewport({ ratio: 1 })
  await expect(page.getByText('Lebenslauf ist noch leer')).toBeInViewport()

  // What the keyboard leaves of this phone would be enough without it
  await page.setViewportSize({ width: 390, height: 560 })
  await expect(createPdf(page)).not.toBeInViewport()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(createPdf(page)).toBeInViewport({ ratio: 1 })

  await page.setViewportSize({ width: 844, height: 390 })
  await expect(createPdf(page)).not.toBeInViewport()
})

test('a small phone with a double text size needs no sideways scrolling', async ({
  page
}) => {
  const screenWidth = 320
  await page.setViewportSize({ width: screenWidth, height: 568 })
  await newResume(page)
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%'
  })
  /**
   * Also finds text that is wider than its element. On phones innerWidth is no
   * measure, it grows with what sticks out.
   */
  const outside = () =>
    page.evaluate(
      (width) =>
        [...document.querySelectorAll<HTMLElement>('main *')]
          .filter((element) => element.offsetParent)
          .filter((element) => {
            const content = document.createRange()
            content.selectNodeContents(element)
            return [element, content].some((part) => {
              const { left, right } = part.getBoundingClientRect()
              return left < -1 || right > width + 1
            })
          })
          .map((element) => element.outerHTML.slice(0, 80)),
      screenWidth
    )
  expect(await outside()).toEqual([])
  await button(page, 'Inhalt sortieren').click()
  expect(await outside()).toEqual([])

  await page.getByRole('button', { name: /^Berufserfahrung Noch/ }).click()
  await button(page, 'Eintrag hinzufügen').click()
  await page
    .getByLabel('Arbeitgeber')
    .fill('Donaudampfschifffahrtsgesellschaft'.repeat(2))
  for (const point of ['Punkt 1', 'Punkt 2']) {
    await button(page, 'Punkt hinzufügen').click()
    await page.getByLabel(point, { exact: true }).fill('Qualitätssicherung 🎉')
  }
  expect(await outside()).toEqual([])
  await button(page, 'Aufgaben und Erfolge sortieren').click()
  expect(await outside()).toEqual([])
  await button(page, 'Zurück').click()
  await expect(page.getByLabel('Überschrift im PDF')).toBeVisible()
  expect(await outside()).toEqual([])
})

test('everything that can be tapped is large enough', async ({ page }) => {
  await newResume(page)
  await button(page, 'Inhalt sortieren').click()
  const small = () =>
    page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('button, input, select')]
        .filter((element) => element.offsetParent)
        .filter((element) => {
          const { width, height } = element.getBoundingClientRect()
          return width < 44 || height < 44
        })
        .map((element) => element.outerHTML.slice(0, 80))
    )
  expect(await small()).toEqual([])
})

test('the font has the letters of German and Polish names', async ({
  page
}) => {
  await newResume(page)
  const missing = await page.evaluate(async () => {
    const context = document.createElement('canvas').getContext('2d')
    const text = 'äöüßẞÄÖÜ€ąćęłńóśźżŁŻ„“–…'
    await document.fonts.load('16px "Geist Variable"', text)
    if (!context) {
      return text
    }
    const width = (font: string, letter: string) => {
      context.font = `100px ${font}`
      return context.measureText(letter).width
    }
    // A letter that is not in the font comes from the next one
    return Array.from(text).filter(
      (letter) =>
        width('"Geist Variable", monospace', letter) !==
        width('"Geist Variable", serif', letter)
    )
  })
  expect(missing).toEqual([])
})

test('only a keyboard shows which button has the focus', async ({ page }) => {
  await newResume(page)
  const sort = button(page, 'Inhalt sortieren')
  const outline = () =>
    page.evaluate(() => {
      const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(
        document.activeElement ?? document.body
      )
      return `${outlineStyle} ${outlineWidth} ${outlineColor}`
    })
  await sort.click()
  await button(page, 'Kenntnisse nach oben').click()
  await expect(button(page, 'Kenntnisse nach oben')).toBeFocused()
  expect(await outline()).toMatch(/^none/)
  await page.keyboard.press('Tab')
  await expect(button(page, 'Kenntnisse nach unten')).toBeFocused()
  expect(await outline()).toBe('solid 2px rgb(20, 23, 29)')
})
