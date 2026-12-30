/**
 * The guided tour, for people looking at the work rather than patients. Off
 * until someone turns it on, from the sign-in page, the top of any page, "How it
 * was built" or a link with ?guide=on (or ?guide=access, ?guide=security for another tour).
 * Kept in memory only, and nothing about it is recorded.
 */
import { useSyncExternalStore } from 'react'
import { TOUR_IDS, TOURS, type StopId, type TourId } from './stops'

interface Guide {
  on: boolean; tour: TourId; stop: StopId | null
  /** Where the visitor is in the tour, kept while they look at a stop outside it. */
  place: StopId
  /** The open stop needs another account, so signing out must not lose the place. */
  waiting: boolean
  /** Goes up each time a stop is opened, so the same one can be opened twice. */
  visit: number
}
const asked = () => { try { return new URLSearchParams(location.search).get('guide') } catch { return null } }
const fresh = (on: boolean, tour: TourId = 'highlights'): Guide => ({ on, tour, stop: on ? TOURS[tour][0] : null, place: TOURS[tour][0], waiting: false, visit: 0 })
const start = asked()
let now = fresh(start === 'on' || TOUR_IDS.includes(start as TourId), TOUR_IDS.includes(start as TourId) ? (start as TourId) : 'highlights')
const listeners = new Set<() => void>()
const set = (next: Partial<Guide>) => { now = { ...now, ...next }; listeners.forEach(l => l()) }

export const useGuide = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => now)
export const startGuide = (tour: TourId = 'highlights') => set({ ...fresh(true, tour), visit: now.visit + 1 })
/** Just the stickers, on whatever page is open. Nothing opens until one is chosen. */
export const showStickers = () => set({ ...fresh(true), stop: null })
export const endGuide = () => set(fresh(false))
export const openStop = (stop: StopId) => set({ stop, place: TOURS[now.tour].includes(stop) ? stop : now.place, visit: now.visit + 1 })
/** The sign-in page's stop gives way to the tour, which opens after signing in. */
export const closeStop = () => set({ stop: now.stop === 'accounts' ? now.place : null })
export const leaveSignIn = () => { if (now.stop === 'accounts') closeStop() }
export const setWaiting = (waiting: boolean) => { if (now.waiting !== waiting) set({ waiting }) }
/**
 * After signing out, the tour opens again from its first stop. If the visitor
 * left to get the account a stop needs, it opens at that stop, even if they
 * closed the panel on the way out.
 */
export const rewind = () => { if (now.on) { const at = now.waiting ? now.place : TOURS[now.tour][0]; set({ stop: at, place: at }) } }
