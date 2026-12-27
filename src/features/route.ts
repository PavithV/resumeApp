import { useSyncExternalStore } from 'react'

/**
 * The open screen is part of the address, so that the back button of Android
 * works (see MainActivity.kt). `#/edit/<id>` and `#/delete/<id>` lie on top
 * of the list.
 */
export type Route = { screen: 'list' | 'edit' | 'delete'; id?: string }

export function parseRoute(hash: string): Route {
  const [, screen, id] = /^#\/(edit|delete)\/(\w+)$/.exec(hash) ?? []
  return id && (screen === 'edit' || screen === 'delete')
    ? { screen, id }
    : { screen: 'list' }
}

export function open(screen: 'edit' | 'delete', id: string) {
  location.hash = `#/${screen}/${id}`
}

export function goBack() {
  history.back()
}

/** The app always starts with the list, otherwise goBack would leave it */
export function startWithList() {
  history.replaceState(null, '', location.pathname + location.search)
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
