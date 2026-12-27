import assert from 'node:assert/strict'
import { test } from 'vitest'
import { escapeLink, escapeText, escapeVerbatim, splitLetters } from './escape'

const NO_HYPHENS = '\\language\\csname l@nohyphenation\\endcsname '

test('a paragraph becomes a line break', () => {
  assert.equal(escapeText('one\ntwo & three'), 'one\\newline{}two \\& three')
})

test('very long words may wrap, but no command is torn apart', () => {
  assert.equal(escapeText('x'.repeat(40)), 'x'.repeat(40))
  assert.equal(
    escapeText(`a ${'_'.repeat(41)}`),
    `a ${Array(4).fill('\\_'.repeat(10)).join('\\allowbreak{}')}\\allowbreak{}\\_`
  )
  // Not between the two halves of one character
  assert.doesNotMatch(
    escapeText(`x${'𝒜'.repeat(41)}`),
    /[\uD800-\uDBFF](?![\uDC00-\uDFFF])/
  )
})

test('brackets and stars are not read as options of a LaTeX command', () => {
  assert.equal(escapeText('[a] *b'), '{[}a{]} {*}b')
  assert.equal(escapeVerbatim('[*]'), '{[}{*}{]}')
})

test('the first letters of an escaped text are counted as printed', () => {
  assert.deepEqual(splitLetters('Ausbildung', 3), ['Aus', 'bildung'])
  assert.deepEqual(splitLetters('IT', 3), ['IT', ''])
  assert.deepEqual(splitLetters('A B C', 3), ['A B', ' C'])
  assert.deepEqual(splitLetters(escapeText('&\\[<<'), 3), [
    '\\&\\textbackslash{}{[}',
    '<{}<'
  ])
})

test('arrows and shift operators do not become quotes', () => {
  assert.equal(escapeText('cout << x >> y'), 'cout <{}< x >{}> y')
})

test('addresses are protected from the replacements of TeX', () => {
  assert.equal(escapeVerbatim('a--b---c'), 'a-{}-b-{}-{}-c')
  assert.equal(escapeVerbatim('<<>>,,'), '<{}<>{}>,{},')
  assert.equal(
    escapeVerbatim('\'"`_'),
    '\\textquotesingle{}\\textquotedbl{}\\textasciigrave{}\\_'
  )
})

test('links wrap after a slash but not inside ://', () => {
  assert.equal(
    escapeLink('https://example.org/a/b'),
    `\\href{https://example.org/a/b}{${NO_HYPHENS}https://example.org/\\allowbreak{}a/\\allowbreak{}b}`
  )
})

test('long addresses wrap where it reads best', () => {
  const breaks = (address: string) =>
    escapeLink(address).split(NO_HYPHENS)[1]?.split('\\allowbreak{}')
  assert.deepEqual(
    breaks('alexandra.featherstonehaugh-montgomery@example.org'),
    ['alexandra', '.featherstonehaugh-', 'montgomery', '@example', '.org}']
  )
  const short = 'example.org/alexandra-featherstonehaugh'
  assert.deepEqual(breaks(short), [
    'example.org/',
    'alexandra-featherstonehaugh}'
  ])
  assert.deepEqual(breaks(`example.org/${'x'.repeat(41)}`), [
    'example.org/',
    ...Array<string>(4).fill('x'.repeat(10)),
    'x}'
  ])
})

test('the target of a link keeps every character', () => {
  assert.equal(
    escapeLink('example.org/~a--b?x=1&y=50%25#c_d'),
    `\\href{https://example.org/\\~a--b?x=1\\&y=50\\%25\\#c\\_d}{${NO_HYPHENS}example.org/\\allowbreak{}\\textasciitilde{}a-{}-b?\\allowbreak{}x=1\\&\\allowbreak{}y=50\\%25\\#c\\_d}`
  )
})

test('text that is no address does not become a link', () => {
  assert.equal(escapeLink('on request'), 'on request')
  assert.equal(escapeLink('javascript:alert(1)'), 'javascript:alert(1)')
})
