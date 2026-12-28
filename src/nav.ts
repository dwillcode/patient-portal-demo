import { useEffect } from 'react'

/**
 * Hash routes: `#section`, `#section/item` for one message, result, visit,
 * statement or medicine, and `?for=record` to open it on another record the
 * account can see. Every part is checked against a strict pattern; the record
 * is checked again against the account's access before anything opens.
 */
export interface Loc { route: string; item: string; forRec: string }
const ID = /^[A-Za-z0-9_-]{1,64}$/

export function parseHash(h: string = location.hash): Loc {
  const raw = h.replace(/^#/, '')
  const [path = '', query = ''] = raw.split('?')
  const [route = '', item = ''] = path.split('/')
  let forRec = ''
  try { forRec = new URLSearchParams(query).get('for') ?? '' } catch { /* ignore */ }
  return { route, item: ID.test(item) ? item : '', forRec: ID.test(forRec) ? forRec : '' }
}

/** Builds a link the back button and bookmarks can use. */
export function link(route: string, item?: string, forRec?: string) {
  return `#${route}${item ? `/${item}` : ''}${forRec ? `?for=${forRec}` : ''}`
}

/**
 * Points the current address at another record, after someone picks one by hand,
 * so an old `?for=` can't pull them back. Stays on the same section, drops an item
 * that belonged to the last person, and replaces the history entry so Back still
 * goes to the page before. replaceState is silent, so listeners are told here.
 */
export function readdress(recordId: string) {
  const { route, item } = parseHash()
  const next = link(route || 'home', item === 'new' ? item : '', recordId)
  try { history.replaceState(null, '', location.pathname + location.search + next) } catch { location.hash = next }
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

/**
 * Adds the open record to the current address if it doesn't name one, so that
 * after a link to someone else, Back returns to the same person's page.
 */
export function pinAddress(recordId: string) {
  const { route, item, forRec } = parseHash()
  if (forRec) return
  try { history.replaceState(null, '', location.pathname + location.search + link(route || 'home', item, recordId)) } catch { /* ignore */ }
}

/** The item the current address points at, read once when a page opens (pages remount per item). */
export const routeItem = () => parseHash().item

/**
 * Moves focus to the item a deep link points at, so keyboard and screen reader
 * users land on it, not at the top of the page. The element carries
 * data-item and tabIndex -1. Scrolling jumps, never glides, so it respects
 * reduced-motion settings.
 */
export function useFocusItem(id: string, found: boolean) {
  useEffect(() => {
    if (!id || !found) return
    const el = document.querySelector<HTMLElement>(`[data-item="${id}"]`)
    if (!el) return
    el.focus({ preventScroll: true })
    el.scrollIntoView?.({ block: 'start' })
  }, [id, found])
}
