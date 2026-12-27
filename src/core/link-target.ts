const ALLOWED_SCHEME = /^(https?|mailto|tel):(?=.)/i

/** example.org, www.example.org:8080/path, but not "on request" or 1.5 */
const WEB_ADDRESS = /^[^\s/:@?#]+\.[^\s/:@?#.\d][^\s/:@?#.]+(:\d+)?([/?#]|$)/

const EMAIL = /^[^\s/:@]+@[^\s/:@]+\.[^\s/:@.]{2,}$/

/**
 * Where a link leads that was typed as `text`. The scheme may be missing.
 * Returns undefined for schemes that are not allowed and for other text.
 */
export function linkTarget(text: string): string | undefined {
  let address = text
  if (EMAIL.test(text)) {
    address = `mailto:${text}`
  } else if (WEB_ADDRESS.test(text)) {
    address = `https://${text}`
  } else if (!ALLOWED_SCHEME.test(text)) {
    return undefined
  }
  if (/\s/.test(address.trim()) && !/^tel:/i.test(address)) {
    return undefined
  }
  try {
    // Turns letters such as ü into the form that links need
    const { href } = new URL(address)
    // These are not part of any valid link, but URL leaves some of them alone
    return href.replace(/[\s\\^{}|"`<>]/g, encodeURIComponent)
  } catch {
    return undefined
  }
}
