/**
 * What people chose on the Your choices page: communication needs, when results
 * show, what a caregiver can open, the pharmacy and reminders. Kept outside the signed-in
 * session on purpose, so what Evelyn chooses still applies when Marcus signs
 * in. In memory only: reloading the page puts everything back. A real portal
 * keeps and enforces all of this on the server.
 */
import { useSyncExternalStore } from 'react'
import type { Accommodations } from './data/patient'
import { canOpen, personas, type Access, type Persona, type Section } from './data/households'

/** The parts someone can choose to share or not. The other pages hold nothing private. */
export const SHAREABLE = ['appointments', 'messages', 'results', 'medications', 'record', 'billing'] as const satisfies readonly Section[]
export type Shareable = (typeof SHAREABLE)[number]
export type Timing = 'now' | 'reviewed'
export type RemindBy = 'text' | 'email' | 'both' | 'none'
/** The parts that stay private between a teen and the care team until the teen shares them. The clinic's policy keeps the rest open to a parent. */
export const TEEN_PARTS = ['messages', 'results', 'medications'] as const satisfies readonly Shareable[]
interface Sharing { hidden: Shareable[]; stopped: boolean }

export interface Pharmacy { id: string; name: string; address: string; phone?: string }
export const PHARMACIES: Pharmacy[] = [
  { id: 'corner', name: 'Sample Corner Pharmacy', address: '20 Placeholder Rd, Springfield' },
  { id: 'market', name: 'Example Market Pharmacy', address: '415 Demo Ave, Springfield' },
  { id: 'mail', name: 'Demo Mail Pharmacy', address: '' },
]

interface Choices {
  timing: Record<string, Timing>
  remind: Record<string, RemindBy>
  pharmacy: Record<string, string>
  /** Pharmacies people added themselves, by record. */
  ownPharmacies: Record<string, Pharmacy[]>
  /** By record and then by the account that was given access. */
  sharing: Record<string, Sharing>
  /** Help at visits, by record. */
  needs: Record<string, Accommodations>
  /** People who asked for text or messages only, never a phone call. */
  written: Record<string, boolean>
}
const START: Choices = { timing: {}, remind: {}, pharmacy: {}, ownPharmacies: {}, sharing: {}, needs: {}, written: {} }
let now = START
const listeners = new Set<() => void>()
const set = (next: Choices) => { now = next; listeners.forEach(l => l()) }
export const resetChoices = () => set(START)
export const useChoices = () => useSyncExternalStore(l => { listeners.add(l); return () => { listeners.delete(l) } }, () => now)

const key = (recordId: string, userId: string) => `${recordId}/${userId}`
const OPEN: Sharing = { hidden: [], stopped: false }
const TEEN: Sharing = { hidden: [...TEEN_PARTS], stopped: false }
const isTeens = (recordId: string, userId: string) => personas.some(p => p.user.id === userId && p.access.some(a => a.recordId === recordId && a.level === 'limited'))

export const timingOf = (c: Choices, userId: string): Timing => c.timing[userId] ?? 'now'
export const remindOf = (c: Choices, userId: string): RemindBy => c.remind[userId] ?? 'text'
const NO_OWN: Pharmacy[] = []
export const ownPharmacies = (c: Choices, recordId: string): Pharmacy[] => c.ownPharmacies[recordId] ?? NO_OWN
export const pharmacyOf = (c: Choices, recordId: string): Pharmacy => [...PHARMACIES, ...ownPharmacies(c, recordId)].find(p => p.id === c.pharmacy[recordId]) ?? PHARMACIES[0]
export const sharingOf = (c: Choices, recordId: string, userId: string): Sharing => c.sharing[key(recordId, userId)] ?? (isTeens(recordId, userId) ? TEEN : OPEN)

const NO_NEEDS: Accommodations = {}
export const needsOf = (c: Choices, recordId: string): Accommodations => c.needs[recordId] ?? NO_NEEDS
export const writtenOf = (c: Choices, userId: string): boolean => c.written[userId] ?? false
export const setNeeds = (recordId: string, v: Accommodations) => set({ ...now, needs: { ...now.needs, [recordId]: v } })
export const setWritten = (userId: string, v: boolean) => set({ ...now, written: { ...now.written, [userId]: v } })

export const setTiming = (userId: string, v: Timing) => set({ ...now, timing: { ...now.timing, [userId]: v } })
export const setRemind = (userId: string, v: RemindBy) => set({ ...now, remind: { ...now.remind, [userId]: v } })
export const setPharmacy = (recordId: string, id: string) => set({ ...now, pharmacy: { ...now.pharmacy, [recordId]: id } })
const setOwn = (recordId: string, list: Pharmacy[]) => set({ ...now, ownPharmacies: { ...now.ownPharmacies, [recordId]: list } })
/** Adds a pharmacy, sends refills there, and returns its id, which says nothing about it. */
export function addPharmacy(recordId: string, v: Omit<Pharmacy, 'id'>): string {
  const own = ownPharmacies(now, recordId)
  const id = `own-${Math.max(0, ...own.map(p => Number(p.id.slice(4)))) + 1}`
  setOwn(recordId, [...own, { ...v, id }])
  setPharmacy(recordId, id)
  return id
}
export const editPharmacy = (recordId: string, id: string, v: Omit<Pharmacy, 'id'>) => setOwn(recordId, ownPharmacies(now, recordId).map(p => (p.id === id ? { ...v, id } : p)))
/** Returns where refills go now: the first on the clinic's list if the removed one was in use. */
export function removePharmacy(recordId: string, id: string): Pharmacy {
  setOwn(recordId, ownPharmacies(now, recordId).filter(p => p.id !== id))
  if (now.pharmacy[recordId] === id) setPharmacy(recordId, PHARMACIES[0].id)
  return pharmacyOf(now, recordId)
}
export const setSharing = (recordId: string, userId: string, v: Partial<Sharing>) =>
  set({ ...now, sharing: { ...now.sharing, [key(recordId, userId)]: { ...sharingOf(now, recordId, userId), ...v } } })

/** An account with the choices of the people it helps applied: what isn't shared is closed, and stopped access is gone. */
export function effective(p: Persona, c: Choices): Persona {
  return {
    ...p,
    access: p.access.flatMap((a): Access[] => {
      if (a.level === 'limited') {
        const { hidden } = sharingOf(c, a.recordId, p.user.id), shared = TEEN_PARTS.filter(s => !hidden.includes(s))
        return [shared.length ? { ...a, shared } : a]
      }
      if (a.relation !== 'caregiver') return [a]
      const s = sharingOf(c, a.recordId, p.user.id)
      return s.stopped ? [] : s.hidden.length ? [{ ...a, hidden: s.hidden }] : [a]
    }),
  }
}

/** The people whose access to a record its patient can change: anyone they invited, and a teen's parent. */
export const grantsOn = (recordId: string) =>
  personas.flatMap(p => p.access.filter(a => a.recordId === recordId && (a.relation === 'caregiver' || a.level === 'limited')).map(access => ({ user: p.user, access })))

/**
 * Visit summaries, check-in and visit preparation mix visits, messages,
 * results, medicines and conditions on one page. So they open only for someone
 * who can see all of those; one closed part closes them too. A teen's parent never can.
 */
export const wholeCare = (a: Access) => a.level === 'full' && SHAREABLE.every(s => s === 'billing' || canOpen(a, s))
