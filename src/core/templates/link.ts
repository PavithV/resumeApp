/**
 * A clickable address. It may wrap after a single slash, but never with a hyphen,
 * because that would read like a part of the address.
 */
export function link(url: string) {
  const text = url.replace(/([^/])\/(?=[^/])/g, '$1/\\allowbreak{}')
  return `\\href{${url}}{\\language\\csname l@nohyphenation\\endcsname ${text}}`
}
