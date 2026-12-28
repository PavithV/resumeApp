import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'

const css = readFileSync(join(import.meta.dirname, 'style.css'), 'utf8')
  // Comments may name what is not allowed
  .replace(/\/\*[^]*?\*\//g, '')

/** The rules after the variables at the top */
const rules = css.slice(css.indexOf('}') + 1)

test('uses nothing that Chrome 69 does not know', () => {
  const unknown =
    /(?<![-\w])(?:gap|row-gap|column-gap|inset|aspect-ratio|accent-color)\s*:|:focus-visible|:is\(|:where\(|:has\(|(?<![-\w])(?:min|max|clamp|color-mix)\(|@layer|@container|&|\d[sdl]v[hw]/g
  expect(css.match(unknown)).toBeNull()
})

test('has all colors in one place', () => {
  expect(rules.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi)).toBeNull()
})

test('has all sizes of text, corners and distances in one place', () => {
  const fixed = [
    ...rules.matchAll(
      /(?:font-size|border-radius|margin[-a-z]*|padding[-a-z]*|gap)\s*:([^;]+);/g
    )
  ]
    .map(([rule]) => rule)
    // Borders of one pixel are no distance
    .filter((rule) => /\d(?:\.\d+)?(?:rem|px)/.test(rule.replace(/\b1px/g, '')))
  expect(fixed).toEqual([])
})

test('adds nothing to the name of a button', () => {
  // Chrome 69 puts a space next to it, screen readers and Maestro then get
  // another name
  expect(rules.match(/(?:button|\.item)[^\s,{]*::(?:before|after)/g)).toBeNull()
})

test('draws each icon on its own', () => {
  // Only screenshots of the emulators show what goes wrong without it, see
  // PLAN.md, section 14
  expect(css).toMatch(/\n\.icon\s*\{[^}]*will-change:\s*transform/)
})

test('has the variables also behind dialogs', () => {
  // ::backdrop does not get them from :root before Chrome 122
  expect(css.trimStart()).toMatch(/^:root,\s*::backdrop\s*\{/)
})

test('keeps empty messages in the page', () => {
  // Android 16 does not tell screen readers about a text that appears in an
  // element that was hidden before
  expect(css.match(/:empty\s*\{[^}]*display:\s*none/g)).toBeNull()
})
