import { expect, test, type Page } from './test'
import { restart } from './restart'

/** The names of the phone and tablet in playwright.config.ts */
const isTablet = () => test.info().project.name === 'tablet'

const saved = (page: Page) =>
  expect(page.getByText('Gespeichert', { exact: true })).toBeVisible()

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

async function newResume(page: Page) {
  await page.goto('/')
  await button(page, 'Neuer Lebenslauf').click()
}

/** From the overview. The name of the button goes on with a summary. */
async function openSection(page: Page, name: string) {
  await page
    .getByRole('button', { name: new RegExp(`^${name} (Noch|\\d|Steht)`) })
    .click()
}

/** What the app has stored for the only resume */
const stored = (page: Page) =>
  page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('resume/'))
    const file = JSON.parse(localStorage.getItem(key ?? '') ?? '') as {
      resume: Record<string, unknown>
    }
    return file.resume
  })

async function addEntry(page: Page, label: string, text: string) {
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel(label, { exact: true }).fill(text)
  await button(page, 'Zurück').click()
}

const entries = (page: Page, section: string) =>
  page.getByRole('list', { name: section }).getByRole('listitem')

test('fills in every section', async ({ page }) => {
  await newResume(page)
  await expect(page.getByText('Lebenslauf ist noch leer')).toBeVisible()

  await openSection(page, 'Persönliche Daten')
  for (const [label, text] of [
    ['Name', 'Jörg Größmann'],
    ['E-Mail', 'joerg@example.org'],
    ['Telefon', '+49 170 0000000'],
    ['Adresse oder Ort', 'Straße 5, Ulm'],
    ['Webseite', 'example.org']
  ] as const) {
    await page.getByLabel(label, { exact: true }).fill(text)
  }
  await button(page, 'Zurück').click()
  await expect(
    page.getByRole('button', { name: 'Persönliche Daten Jörg Größmann' })
  ).toBeVisible()
  await expect(page.getByText('Lebenslauf ist noch leer')).toBeHidden()

  await openSection(page, 'Berufserfahrung')
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel('Arbeitgeber').fill('Müller & Söhne')
  await page.getByLabel('Position').fill('Entwickler')
  await page.getByLabel('Beginn').fill('10/2019')
  await button(page, 'Punkt hinzufügen').click()
  await expect(page.getByLabel('Punkt 1', { exact: true })).toBeFocused()
  await page.getByLabel('Punkt 1', { exact: true }).fill('Erstens\nWeiter')
  await button(page, 'Punkt hinzufügen').click()
  await page.getByLabel('Punkt 2', { exact: true }).fill('Zweitens')
  await button(page, 'Aufgaben und Erfolge sortieren').click()
  await button(page, 'Punkt 2 nach oben').click()
  await expect(page.getByLabel('Punkt 1', { exact: true })).toHaveValue(
    'Zweitens'
  )
  await button(page, 'Zurück').click()
  await page.getByLabel('Überschrift im PDF').fill('Stationen')
  await button(page, 'Zurück').click()

  await openSection(page, 'Kenntnisse')
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel('Bereich').fill('Sprachen')
  await page
    .getByRole('textbox', { name: 'Kenntnisse' })
    .pressSequentially('Deutsch\nEnglisch, fließend')
  await saved(page)

  const resume = await stored(page)
  expect(resume.basics).toEqual({
    name: 'Jörg Größmann',
    email: 'joerg@example.org',
    phone: '+49 170 0000000',
    location: { address: 'Straße 5, Ulm' },
    website: 'example.org'
  })
  expect(resume.work).toEqual([
    {
      name: 'Müller & Söhne',
      position: 'Entwickler',
      startDate: '10/2019',
      highlights: ['Zweitens', 'Erstens\nWeiter']
    }
  ])
  expect(resume.headings).toEqual({ work: 'Stationen' })
  expect(resume.skills).toEqual([
    { name: 'Sprachen', keywords: ['Deutsch', 'Englisch, fließend'] }
  ])
})

test('moves entries, and the focus stays with them', async ({ page }) => {
  await newResume(page)
  await openSection(page, 'Projekte')
  await addEntry(page, 'Projekt', 'A')
  await addEntry(page, 'Projekt', 'B')
  await addEntry(page, 'Projekt', 'C')
  const list = entries(page, 'Projekte')
  await expect(list).toContainText(['A', 'B', 'C'])

  await button(page, 'Projekte sortieren').click()
  await button(page, 'C nach oben').click()
  await expect(button(page, 'C nach oben')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(list).toContainText(['C', 'A', 'B'])
  // Nothing happens at the end of the list, but the focus stays
  await expect(button(page, 'C nach oben')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(list).toContainText(['C', 'A', 'B'])
})

test('moves sections in the PDF', async ({ page }) => {
  await newResume(page)
  const list = entries(page, 'Inhalt')
  await expect(list.first()).toContainText('Ausbildung')
  await button(page, 'Inhalt sortieren').click()
  // The arrows are next to the name, also in the narrow column of a tablet
  const [name, arrow] = await Promise.all([
    list.first().getByRole('button').first().boundingBox(),
    button(page, 'Ausbildung nach unten').boundingBox()
  ])
  expect(arrow?.y).toBeLessThan((name?.y ?? 0) + (name?.height ?? 0))

  await button(page, 'Berufserfahrung nach oben').click()
  await expect(list.first()).toContainText('Berufserfahrung')
  await expect(button(page, 'Berufserfahrung nach oben')).toBeFocused()
  await saved(page)
  expect((await stored(page)).sections).toEqual([
    'profile',
    'work',
    'education',
    'skills',
    'projects',
    'awards'
  ])
})

test('brings back what was deleted', async ({ page }) => {
  await newResume(page)
  await openSection(page, 'Auszeichnungen')
  await addEntry(page, 'Auszeichnung', 'Erster')
  await addEntry(page, 'Auszeichnung', 'Zweiter')
  const list = entries(page, 'Auszeichnungen')
  await button(page, 'Erster löschen').click()
  await expect(list).toHaveCount(1)
  await expect(page.getByText('Gelöscht: Erster')).toBeVisible()
  await button(page, 'Rückgängig').click()
  await expect(list).toContainText(['Erster', 'Zweiter'])
  await expect(button(page, 'Rückgängig')).toBeHidden()

  // The offer belongs to this screen
  await button(page, 'Zweiter löschen').click()
  await button(page, 'Zurück').click()
  await expect(button(page, 'Rückgängig')).toBeHidden()
})

test('opens the last screen after a restart', async ({ page }) => {
  await newResume(page)
  await openSection(page, 'Berufserfahrung')
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel('Arbeitgeber').fill('Muster GmbH')
  await saved(page)

  await restart(page)
  await expect(page.getByLabel('Arbeitgeber')).toHaveValue('Muster GmbH')
  await page.goBack()
  await expect(entries(page, 'Berufserfahrung')).toHaveCount(1)
  await page.goBack()
  await expect(page.getByLabel('Titel')).toBeVisible()
  await page.goBack()
  await expect(button(page, 'Neuer Lebenslauf')).toBeVisible()

  await restart(page)
  await expect(button(page, 'Neuer Lebenslauf')).toBeVisible()
})

test('turning the device keeps the input and the screen', async ({ page }) => {
  await newResume(page)
  await openSection(page, 'Persönliche Daten')
  await page.getByLabel('Name', { exact: true }).fill('Ada')
  const size = page.viewportSize()
  await page.setViewportSize({
    width: size?.height ?? 0,
    height: size?.width ?? 0
  })
  await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ada')
  await expect(page.getByLabel('Name', { exact: true })).toBeFocused()
})

test('opening a section does not take the focus from an input', async ({
  page
}) => {
  await newResume(page)
  if (isTablet()) {
    // Its fields are next to the overview already
    const name = page.getByLabel('Name', { exact: true })
    await name.fill('Ada')
    await page.evaluate(() => {
      location.hash += '/profile'
    })
    await expect(page).toHaveURL(/profile$/)
    await page.waitForTimeout(200)
    await expect(name).toBeFocused()
    await expect(name).toHaveValue('Ada')
  } else {
    await openSection(page, 'Persönliche Daten')
    await expect(
      page.getByRole('heading', { name: 'Persönliche Daten' })
    ).toBeFocused()
  }
})

test('shows the sections next to the content only on tablets', async ({
  page
}) => {
  await newResume(page)
  await expect(page.getByLabel('Titel')).toBeVisible()
  await expect(page.getByLabel('Telefon')).toBeVisible({ visible: isTablet() })

  await openSection(page, 'Kenntnisse')
  await addEntry(page, 'Bereich', 'Sprachen')
  await expect(page.getByLabel('Titel')).toBeVisible({ visible: isTablet() })
  if (isTablet()) {
    // From an entry straight to another section, and back to the overview
    await button(page, 'Sprachen').click()
    await openSection(page, 'Projekte')
    await expect(page.getByLabel('Bereich')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Projekte' })).toBeVisible()
    await page.goBack()
    await expect(page.getByLabel('Telefon')).toBeVisible()
    await page.goBack()
    await expect(button(page, 'Neuer Lebenslauf')).toBeVisible()
  }
})

test('names characters that the template cannot print', async ({ page }) => {
  await newResume(page)
  await openSection(page, 'Kenntnisse')
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel('Bereich').fill('Sprachen 😀')
  await page
    .getByRole('textbox', { name: 'Kenntnisse' })
    .fill('日本語\nDeutsch')
  const warnings = page.getByText('kann diese Zeichen nicht drucken')
  await expect(warnings).toHaveText([/„Pro“ .*: 😀$/, /„Pro“ .*: 日 本 語$/])
  await expect(page.getByLabel('Bereich')).toHaveAccessibleDescription(/😀/)
  await button(page, 'Zurück').click()
  await button(page, 'Zurück').click()
  await expect(
    page.getByRole('button', { name: /^Kenntnisse 1 Eintrag Bitte prüfen/ })
  ).toBeVisible()
})

test('counts characters near the limit and never cuts a text', async ({
  page
}) => {
  await newResume(page)
  await openSection(page, 'Auszeichnungen')
  await button(page, 'Eintrag hinzufügen').click()
  const summary = page.getByLabel('Beschreibung')
  await summary.fill('a'.repeat(4000))
  await expect(page.getByText('Zeichen', { exact: false })).toBeHidden()
  await summary.fill('a'.repeat(4500))
  await expect(page.getByText('4.500 von 5.000 Zeichen')).toBeVisible()
  await summary.fill('a'.repeat(5001))
  await expect(
    page.getByText('5.001 von 5.000 Zeichen. Bitte kürze den Text.')
  ).toBeVisible()
  await expect(summary).toHaveValue('a'.repeat(5001))
})

test('offers sections that an imported file has left out', async ({ page }) => {
  await newResume(page)
  await saved(page)
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('resume/'))
    const text = localStorage.getItem(key ?? '') ?? ''
    localStorage.setItem(
      key ?? '',
      text.replace(/"sections":\[.*?\]/, '"sections":["work"]')
    )
  })
  await page.reload()
  await expect(entries(page, 'Inhalt')).toHaveCount(1)
  await button(page, 'Kenntnisse ins PDF aufnehmen').click()
  await expect(entries(page, 'Inhalt')).toHaveCount(2)
  await button(page, 'Persönliche Daten ins PDF aufnehmen').click()
  await saved(page)
  expect((await stored(page)).sections).toEqual(['profile', 'work', 'skills'])
})

test('long content fits the screen of a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 380 })
  await newResume(page)
  const overflow = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
  expect(await overflow()).toBeLessThanOrEqual(0)
  await openSection(page, 'Berufserfahrung')
  await button(page, 'Eintrag hinzufügen').click()
  await page
    .getByLabel('Arbeitgeber')
    .fill('Donaudampfschifffahrtsgesellschaft'.repeat(3))
  await button(page, 'Punkt hinzufügen').click()
  const point = page.getByLabel('Punkt 1', { exact: true })
  await point.fill('Donaudampfschifffahrtsgesellschaft '.repeat(20))
  // It grows, so that no text hides inside
  expect(
    await point.evaluate((input) => input.scrollHeight - input.clientHeight)
  ).toBeLessThanOrEqual(1)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await expect(page.getByText(/^(Noch nicht g|G)espeichert$/)).toBeInViewport({
    ratio: 1
  })
  await button(page, 'Zurück').click()
  await expect(entries(page, 'Berufserfahrung')).toHaveCount(1)
  await button(page, 'Zurück').click()
  expect(await overflow()).toBeLessThanOrEqual(0)
})

test('the input is not hidden behind the bar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 380 })
  await newResume(page)
  await openSection(page, 'Persönliche Daten')
  for (const label of ['Webseite', 'Telefon', 'Name']) {
    const input = page.getByLabel(label, { exact: true })
    // Before the screen is open, it cannot get the focus
    await expect(input).toBeVisible()
    await input.focus()
    const isOnTop = await input.evaluate((element) => {
      const { left, top } = element.getBoundingClientRect()
      return document.elementFromPoint(left + 10, top + 5) === element
    })
    expect(isOnTop).toBe(true)
  }
})

test('a tap on a button leaves the keyboard open', async ({ page }) => {
  await newResume(page)
  await openSection(page, 'Berufserfahrung')
  await button(page, 'Eintrag hinzufügen').click()
  await page.getByLabel('Arbeitgeber', { exact: true }).fill('Firma GmbH')
  // When a button got the focus, WebView 91 scrolled during the tap, and the
  // click hit something else
  await page.evaluate(() => {
    document.addEventListener('focusin', ({ target }) => {
      const focused = document.documentElement.dataset
      focused.log = `${focused.log ?? ''}${(target as Element).tagName} `
    })
  })
  await button(page, 'Punkt hinzufügen').click()
  await expect(page.getByLabel('Punkt 1', { exact: true })).toBeFocused()
  await expect(page.locator('html')).toHaveAttribute('data-log', 'TEXTAREA ')
})

test('a screen begins at the top, and the one above stays where it was', async ({
  page
}) => {
  await page.setViewportSize({ width: 320, height: 380 })
  await newResume(page)
  const scrolled = () => page.evaluate(() => window.scrollY)
  await button(page, 'Inhalt sortieren').click()
  // The button that is tapped below, so that the tap does not scroll again
  await button(page, 'Kenntnisse nach oben').scrollIntoViewIfNeeded()
  const before = await scrolled()
  expect(before).toBeGreaterThan(100)
  await openSection(page, 'Kenntnisse')
  await expect(page.getByRole('heading', { name: 'Kenntnisse' })).toBeFocused()
  expect(await scrolled()).toBe(0)
  await button(page, 'Zurück').click()
  await expect(page.getByLabel('Titel')).toBeVisible()
  expect(await scrolled()).toBe(before)
})

test('the arrows are only there while sorting', async ({ page }) => {
  await newResume(page)
  await openSection(page, 'Projekte')
  const sort = button(page, 'Projekte sortieren')
  const done = button(page, 'Projekte sortieren: Fertig')
  const arrows = entries(page, 'Projekte').getByRole('button', {
    name: /nach (oben|unten)$/
  })
  await addEntry(page, 'Projekt', 'A')
  // A single entry has no order
  await expect(entries(page, 'Projekte')).toHaveCount(1)
  await expect(sort).toBeHidden()
  await addEntry(page, 'Projekt', 'B')

  await expect(sort).toHaveText('Sortieren')
  await expect(sort).toHaveAttribute('aria-pressed', 'false')
  await expect(arrows).toHaveCount(0)
  await sort.click()
  await expect(done).toHaveText('Fertig')
  await expect(done).toHaveAttribute('aria-pressed', 'true')
  await expect(arrows).toHaveCount(4)

  // With a keyboard the focus goes along, and does not get lost at the end
  await button(page, 'A nach unten').focus()
  await page.keyboard.press('Enter')
  await expect(entries(page, 'Projekte')).toContainText(['B', 'A'])
  await expect(button(page, 'A nach unten')).toBeFocused()
  await done.click()
  await expect(arrows).toHaveCount(0)
  await expect(sort).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(done).toBeFocused()
  await expect(arrows).toHaveCount(4)
})

test('sections and points can be sorted on their own', async ({ page }) => {
  await newResume(page)
  await button(page, 'Inhalt sortieren').click()
  await expect(button(page, 'Kenntnisse nach oben')).toBeVisible()
  await button(page, 'Inhalt sortieren: Fertig').click()
  await expect(button(page, 'Kenntnisse nach oben')).toBeHidden()

  await openSection(page, 'Berufserfahrung')
  await button(page, 'Eintrag hinzufügen').click()
  await button(page, 'Punkt hinzufügen').click()
  const sort = button(page, 'Aufgaben und Erfolge sortieren')
  await expect(page.getByLabel('Punkt 1', { exact: true })).toBeVisible()
  await expect(sort).toBeHidden()
  await button(page, 'Punkt hinzufügen').click()
  await sort.click()
  await button(page, 'Punkt 1 nach unten').click()
  await expect(button(page, 'Punkt 2 nach unten')).toBeFocused()
})
