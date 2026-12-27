import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { getList } from './editor/edit'
import { DEFAULT_SECTIONS } from '../core/sanitize'
import type { SectionId } from '../core/section-order'
import type { LibraryState } from '../storage/library'

/**
 * The open screen is part of the address, so that the back button of Android
 * works (see MainActivity.kt):
 *
 *     #/edit/<id>/<section>/<number of the entry>
 *     #/edit/<id>/template
 *     #/edit/<id>/pdf
 *     #/delete/<id>
 *     #/about
 *     #/about/licenses
 *     #/about/privacy
 *
 * Every part after the first is a step deeper. The history always holds the
 * steps above the open screen, so that going back leads one step up.
 */
export type Route =
  | { screen: 'list' | 'about' | 'licenses' | 'privacy' }
  | { screen: 'delete'; id: string }
  | { screen: 'template' | 'pdf'; id: string }
  | { screen: 'edit'; id: string; section?: SectionId; entry?: number }

/** Where the address of the last screen is kept for the next start */
const STORAGE_KEY = 'screen'

export function parseRoute(hash: string): Route {
  const about = /^#\/about(?:\/(licenses|privacy))?$/.exec(hash)
  if (about) {
    return {
      screen: (about[1] as 'licenses' | 'privacy' | undefined) ?? 'about'
    }
  }
  const [, screen, id, section, entry] =
    /^#\/(edit|delete)\/(\w+)(?:\/([a-z]+)(?:\/(\d{1,4}))?)?$/.exec(hash) ?? []
  if (!id) {
    return { screen: 'list' }
  }
  if (screen === 'delete') {
    return section ? { screen: 'list' } : { screen, id }
  }
  if ((section === 'template' || section === 'pdf') && !entry) {
    return { screen: section, id }
  }
  const known = DEFAULT_SECTIONS.find((name) => name === section)
  if (!known) {
    return { screen: 'edit', id }
  }
  return entry && known !== 'profile'
    ? { screen: 'edit', id, section: known, entry: Number(entry) }
    : { screen: 'edit', id, section: known }
}

/** The addresses from the first step below the list to the screen itself */
export function steps(route: Route): string[] {
  if (!('id' in route)) {
    return {
      list: [],
      about: ['#/about'],
      licenses: ['#/about', '#/about/licenses'],
      privacy: ['#/about', '#/about/privacy']
    }[route.screen]
  }
  if (route.screen === 'delete') {
    return [`#/delete/${route.id}`]
  }
  const edit = `#/edit/${route.id}`
  if (route.screen !== 'edit') {
    return [edit, `${edit}/${route.screen}`]
  }
  const { section, entry } = route
  return [
    edit,
    ...(section ? [`${edit}/${section}`] : []),
    ...(section && entry !== undefined ? [`${edit}/${section}/${entry}`] : [])
  ]
}

/** The screen, or the next one above it when what it shows is gone */
export function closest(
  route: Route,
  { documents, unreadable }: Pick<LibraryState, 'documents' | 'unreadable'>
): Route {
  if (!('id' in route)) {
    return route
  }
  const { id } = route
  const document = documents.find((other) => other.id === id)
  if (route.screen === 'delete') {
    const exists = document ?? unreadable.find((other) => other.id === id)
    return exists ? route : { screen: 'list' }
  }
  if (!document) {
    return { screen: 'list' }
  }
  if (route.screen !== 'edit') {
    return route
  }
  const { section, entry } = route
  return section &&
    entry !== undefined &&
    entry >= getList(document.resume, section).length
    ? { screen: 'edit', id, section }
    : route
}

/** Where the page was scrolled to in the steps above the open screen */
const positions: number[] = []

export function navigate(route: Route) {
  const to = steps(route)
  const target = to[to.length - 1] ?? '#'
  const from = steps(parseRoute(location.hash)).length
  positions[from] = window.scrollY

  if (to.length > from) {
    location.hash = target
  } else if (to.length === from) {
    location.replace(target)
  } else {
    // Only on tablets, where the list of sections stays visible
    window.addEventListener(
      'popstate',
      () => {
        location.replace(target)
      },
      { once: true }
    )
    history.go(to.length - from)
  }
}

export function goBack() {
  history.back()
}

/**
 * Opens the screen that was open when the app ended. Android ends apps in the
 * background, and the user expects to find them unchanged. A reloaded page
 * still has its address and history.
 */
export function restoreScreen(state: LibraryState) {
  history.scrollRestoration = 'manual'
  if (!location.hash) {
    const last = parseRoute(localStorage.getItem(STORAGE_KEY) ?? '')
    // Nobody expects a question from long ago
    if (last.screen !== 'delete') {
      for (const step of steps(closest(last, state))) {
        history.pushState(null, '', step)
      }
      window.dispatchEvent(new Event('hashchange'))
    }
  }
  window.addEventListener('hashchange', () => {
    try {
      localStorage.setItem(STORAGE_KEY, location.hash)
    } catch {
      // Without space the next start begins with the list
    }
  })
}

function subscribe(listener: () => void) {
  window.addEventListener('hashchange', listener)
  return () => {
    window.removeEventListener('hashchange', listener)
  }
}

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => location.hash))
}

/** Begins at the top of a new screen, and going back where the user was */
export function useScreenChange(route: Route) {
  const path = steps(route)
  const address = path[path.length - 1] ?? ''
  const depth = path.length
  const isQuestion = route.screen === 'delete'
  const last = useRef({ address, depth, isQuestion })

  useLayoutEffect(() => {
    const before = last.current
    if (address !== before.address && !isQuestion && !before.isQuestion) {
      window.scrollTo(0, depth < before.depth ? (positions[depth] ?? 0) : 0)
    }
  }, [address, depth, isQuestion])

  // Tells screen readers which screen it is
  useEffect(() => {
    const before = last.current
    last.current = { address, depth, isQuestion }
    if (
      address !== before.address &&
      !isQuestion &&
      !before.isQuestion &&
      // Someone who is typing already must not lose the input
      !document.activeElement?.matches('input, textarea, select')
    ) {
      const headings = [
        ...document.querySelectorAll<HTMLElement>('[tabindex="-1"]')
      ].filter((heading) => heading.offsetParent)
      headings[headings.length - 1]?.focus({ preventScroll: true })
    }
  }, [address, depth, isQuestion])
}
