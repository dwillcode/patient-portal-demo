/**
 * The guided tour, for people looking at the work rather than patients. Off
 * until someone turns it on, from the sign-in page, "How it was built" or a
 * link with ?guide=on. Kept in memory only, and nothing about it is recorded.
 */
import { useSyncExternalStore } from 'react'
import { TOUR, type StopId } from './stops'

interface Guide { on: boolean; stop: StopId | null; small: boolean; /** Goes up each time a stop is opened, so the same one can be opened twice. */ visit: number }
const asked = () => { try { return new URLSearchParams(location.search).get('guide') === 'on' } catch { return false } }
const fresh = (on: boolean): Guide => ({ on, stop: on ? TOUR[0] : null, small: false, visit: 0 })
let now = fresh(asked())
const listeners = new Set<() => void>()
const set = (next: Partial<Guide>) => { now = { ...now, ...next }; listeners.forEach(l => l()) }

export const useGuide = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => now)
export const startGuide = () => set({ ...fresh(true), visit: now.visit + 1 })
export const endGuide = () => set(fresh(false))
export const openStop = (stop: StopId) => set({ stop, small: false, visit: now.visit + 1 })
export const closeStop = () => set({ stop: null })
export const shrink = (small: boolean) => set({ small })
/** After signing out: the tour starts again from its first stop. */
export const rewind = () => { if (now.on) set({ stop: TOUR[0], small: false }) }
