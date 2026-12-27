import { join } from 'node:path'
import { expect, test } from 'vitest'
import { de } from '../src/i18n/de'
import { en } from '../src/i18n/en'

/**
 * The store needs the text on a website. After a change in src/i18n/:
 *
 *   npx vitest run scripts/privacy.test.ts -u
 */
test.each([
  ['de', de, 'Datenschutzerklärung der App CVset'],
  ['en', en, 'Privacy policy of the app CVset']
] as const)(
  'docs/privacy.%s.md is what the app shows',
  async (language, texts, title) => {
    const text = [
      `# ${title}`,
      ...texts.privacyText.flatMap(({ heading, paragraphs }) => [
        `## ${heading}`,
        ...paragraphs
      ])
    ].join('\n\n')
    await expect(`${text}\n`).toMatchFileSnapshot(
      join(import.meta.dirname, `../docs/privacy.${language}.md`)
    )
  }
)
