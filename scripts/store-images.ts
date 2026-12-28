/**
 * Takes the pictures for the store, in store/<language>/. Needs a compiler and
 * the TeX files like scripts/previews.ts, and Poppler:
 * npm run store:images -- <program> <bundle> <formats>
 *
 * The screens are those of the dev server. Only the page of the PDF, which its
 * replacement for the compiler cannot make, comes from the real one.
 */
import { chromium, type Browser } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { parseResume } from '../src/core/parse'
import { de } from '../src/i18n/de'
import { en } from '../src/i18n/en'
import { newDocument, writeDocument } from '../src/storage/document'
import { ROOT, writeCase } from './cases'

const [program, bundle, formats] = process.argv.slice(2)
if (!program || !bundle || !formats) {
  throw new Error('usage: <program> <bundle> <formats>')
}

const FONTS = join(ROOT, 'public/templates/template2/fonts')
const asUrl = (file: string, type: string) =>
  `data:${type};base64,${readFileSync(file).toString('base64')}`
/** The font of the picture above the text, the screens have their own */
const ROBOTO = (
  [
    ['Regular', 400],
    ['Medium', 600],
    ['Bold', 700]
  ] as const
)
  .map(
    ([style, weight]) =>
      `@font-face { font-family: Roboto; font-weight: ${weight};
        src: url(${asUrl(join(FONTS, `Roboto-${style}.ttf`), 'font/ttf')}) }`
  )
  .join('\n')

const DEVICES = {
  phone: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 },
  tablet: { viewport: { width: 720, height: 1280 }, deviceScaleFactor: 2 }
}
const LANGUAGES = [
  {
    language: 'de',
    locale: 'de-DE',
    texts: de,
    title: 'Bewerbung Muster GmbH'
  },
  {
    language: 'en',
    locale: 'en-US',
    texts: en,
    title: 'Application Example Ltd'
  }
] as const
type Setting = (typeof LANGUAGES)[number]

function sample(language: 'de' | 'en') {
  const file = join(ROOT, `testdata/sample/${language}.json`)
  const parsed = parseResume(readFileSync(file, 'utf8'))
  if (!parsed.ok) {
    throw new Error(`the sample is not a resume: ${language}`)
  }
  return { ...parsed.resume, selectedTemplate: 10 }
}

/** The first page of the PDF as an address */
function drawPage(language: 'de' | 'en') {
  const work = mkdtempSync(join(tmpdir(), 'store-'))
  writeCase(join(work, 'case'), sample(language), language)
  const pdf = join(work, 'resume.pdf')
  execFileSync(program ?? '', [
    ...['--source', join(work, 'case/main.tex'), '--output', pdf],
    ...['--bundle', bundle ?? '', '--formats', formats ?? '']
  ])
  const image = join(work, 'page')
  execFileSync('pdftoppm', ['-png', '-singlefile', '-r', '150', pdf, image])
  const url = asUrl(`${image}.png`, 'image/png')
  rmSync(work, { recursive: true })
  return url
}

async function takeScreens(
  browser: Browser,
  address: string,
  { language, locale, texts, title }: Setting,
  device: keyof typeof DEVICES
) {
  const page = await browser.newPage({ ...DEVICES[device], locale })
  const document = newDocument(title, language, sample(language))
  await page.addInitScript(
    ([id, text]) => {
      // Starts with the list each time
      localStorage.clear()
      localStorage.setItem(`resume/${id}`, text)
    },
    [document.id, writeDocument(document)] as const
  )
  const button = (name: string | RegExp) =>
    page.getByRole('button', { name }).first()
  const open = async () => {
    await page.goto('about:blank')
    await page.goto(address)
    await button(title).click()
    await page.getByLabel(texts.title).waitFor()
  }
  const take = async (number: number) => {
    await page.addStyleTag({
      content: '::-webkit-scrollbar { display: none }'
    })
    await page.evaluate(async () => {
      await window.document.fonts.ready
      await Promise.all(
        Array.from(window.document.images, (image) => image.decode())
      )
    })
    await page.waitForTimeout(300)
    await page.screenshot({
      path: join(ROOT, `store/${locale}/${device}-${number}.png`)
    })
  }

  await open()
  await button(texts.createPdf).click()
  await page.locator('.pages img').nth(1).waitFor()
  await page.evaluate(
    ([url, status]) => {
      // The sample has one page, the replacement always shows two
      const papers = window.document.querySelectorAll('.pages .paper')
      papers[0]?.querySelector('img')?.setAttribute('src', url)
      papers[1]?.remove()
      const line = window.document.querySelector('main > [role=status]')
      if (line) {
        line.textContent = status
      }
      // Phones show the buttons and only the beginning of the page otherwise
      const buttons = window.document.querySelector('main > div.card')
      const bar = window.document.querySelector('.bar')
      const top =
        (buttons?.getBoundingClientRect().top ?? 0) -
        (bar?.getBoundingClientRect().height ?? 0) -
        8
      // Tablets cannot scroll that far, half a card would stay in the picture
      const page = window.document.documentElement
      if (top <= page.scrollHeight - page.clientHeight) {
        window.scrollTo(0, top)
      }
    },
    [drawPage(language), texts.pdfReady(1)] as const
  )
  await take(1)

  await open()
  await button(new RegExp(`^${texts.template} `)).click()
  await page.getByRole('list', { name: texts.templates }).waitFor()
  await take(2)

  await open()
  await button(new RegExp(`^${texts.sections.work} `)).click()
  await button(/^(Muster GmbH|Example Ltd)/).click()
  await take(3)

  await open()
  await take(4)
  await page.close()
}

/** The icon of the app, and a picture that the store shows above the text */
async function drawGraphics(browser: Browser, { locale, texts }: Setting) {
  const res = join(ROOT, 'android/app/src/main/res')
  const drawable = readFileSync(
    join(res, 'drawable/ic_launcher_foreground.xml'),
    'utf8'
  )
  const [, brand = ''] =
    /name="brand">([^<]+)</.exec(
      readFileSync(join(res, 'values/colors.xml'), 'utf8')
    ) ?? []
  // Android and SVG only name the attributes of a path differently
  const paths = [...drawable.matchAll(/<path\s([^>]+)\/>/g)]
    .map(([, attributes = '']) =>
      attributes
        .replace(/android:pathData/g, 'd')
        .replace(
          /android:strokeLine(Cap|Join)/g,
          (_, end: string) => `stroke-line${end.toLowerCase()}`
        )
        .replace(/android:stroke(Color|Width)/g, (_, end: string) =>
          end === 'Color' ? 'stroke' : 'stroke-width'
        )
    )
    .map((attributes) => `<path fill="none" ${attributes}/>`)
    .join('')
  // An adaptive icon shows the middle two thirds
  const icon = (size: number) => `<svg xmlns="http://www.w3.org/2000/svg"
    viewBox="18 18 72 72" width="${size}" height="${size}">${paths}</svg>`
  for (const [name, width, height, content] of [
    ['icon', 512, 512, icon(512)],
    [
      'feature',
      1024,
      500,
      `${icon(400)}<p><strong>CVset</strong><br>${texts.aboutText}</p>`
    ]
  ] as const) {
    const page = await browser.newPage({ viewport: { width, height } })
    await page.setContent(`<style>${ROBOTO}
      body { margin: 0; height: 100vh; display: flex; align-items: center;
        font: 30px/1.35 Roboto; color: #fff; background: ${brand} }
      svg { flex: none } p { margin: 0 60px 0 0 } strong { font-size: 72px }
      </style>${content}`)
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await page.screenshot({ path: join(ROOT, `store/${locale}/${name}.png`) })
    await page.close()
  }
}

const server = await createServer({ root: ROOT, logLevel: 'error' })
await server.listen()
const address = server.resolvedUrls?.local[0] ?? ''
const browser = await chromium.launch()
for (const setting of LANGUAGES) {
  await drawGraphics(browser, setting)
  await takeScreens(browser, address, setting, 'phone')
  await takeScreens(browser, address, setting, 'tablet')
}
await browser.close()
await server.close()
