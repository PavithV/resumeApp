import { expect, test as base } from '@playwright/test'

export { expect, type Page } from '@playwright/test'

/**
 * Every test also fails when the page changes the text inside of a paragraph
 * without replacing an element. WebView 91 (API 31) goes on telling screen
 * readers the old text then, see src/features/ChangingText.tsx.
 */
export const test = base.extend<{ staleTexts: string[] }>({
  staleTexts: [
    async ({ context }, use) => {
      const stale: string[] = []
      await context.exposeBinding('reportStaleText', (_, text: string) => {
        stale.push(text)
      })
      await context.addInitScript(() => {
        const { reportStaleText } = window as unknown as {
          reportStaleText: (text: string) => void
        }
        new MutationObserver((changes) => {
          for (const { target, oldValue } of changes) {
            const parent = target.parentElement
            // Buttons and headings are fine, their name is their content
            if (
              parent?.closest('p, li, label, [role=status], [role=alert]') &&
              !parent.closest('button, a, summary, h1, h2, h3') &&
              target.nodeValue !== oldValue
            ) {
              reportStaleText(`${oldValue ?? ''} → ${target.nodeValue ?? ''}`)
            }
          }
        }).observe(document, {
          subtree: true,
          characterData: true,
          characterDataOldValue: true
        })
      })
      await use(stale)
      expect(stale, 'texts that WebView 91 does not notice').toEqual([])
    },
    { auto: true }
  ]
})
