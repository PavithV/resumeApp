/**
 * A text inside of a paragraph that changes while it can be seen. React only
 * changes the text itself. WebView 91 (API 31) then does not notice that the
 * paragraph is different, and screen readers go on reading the old text. A new
 * element makes it look again. e2e/test.ts finds the places that need this.
 */
export function ChangingText({ children }: { children: string }) {
  return <span key={children}>{children}</span>
}
