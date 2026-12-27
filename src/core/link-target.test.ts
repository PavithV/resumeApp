import assert from 'node:assert/strict'
import { test } from 'vitest'
import { linkTarget } from './link-target'

const targets: [string, string | undefined][] = [
  ['https://example.org/~a', 'https://example.org/~a'],
  ['HTTP://Example.org/A', 'http://example.org/A'],
  ['example.org', 'https://example.org/'],
  ['www.example.org:8080/a?b#c', 'https://www.example.org:8080/a?b#c'],
  ['ada@example.org', 'mailto:ada@example.org'],
  ['mailto:ada@example.org', 'mailto:ada@example.org'],
  ['tel:+49301234', 'tel:+49301234'],
  ['müller.example/ä b', undefined],
  ['müller.example/ä', 'https://xn--mller-kva.example/%C3%A4'],
  ['example.org/{a}^|\\"`<>', 'https://example.org/%7Ba%7D%5E%7C/%22%60%3C%3E'],
  ['example.org/?a={b}', 'https://example.org/?a=%7Bb%7D'],
  ['on request', undefined],
  ['1.5', undefined],
  ['Dr. Example', undefined],
  ['', undefined],
  ['https:', undefined],
  ['javascript:alert(1)', undefined],
  ['JavaScript:alert.example/', undefined],
  ['file:///etc/passwd', undefined],
  ['data:text/html,x', undefined],
  ['intent://example.org#Intent;end', undefined]
]

for (const [text, target] of targets) {
  test(`the link of "${text}" is ${target ?? 'none'}`, () => {
    assert.equal(linkTarget(text), target)
  })
}
