/**
 * What the clinic would keep on its server for a record that more than one
 * person can open: its visits, messages, refill requests and payments. It's
 * how Daniel sees a visit Alicia booked. In memory only, so reloading the page
 * puts everything back. Records only one person can open, drafts, visit lists,
 * share codes and check-in answers aren't kept: those go at sign-out.
 */
import { useEffect, useState } from 'react'
import { personas, records, type Persona, type RecordData } from './data/households'

type ByRecord<T> = Record<string, T>

/** Every account that can open a record, before anyone's sharing choices. */
export const openers = (recordId: string) => personas.flatMap(p => p.access.filter(a => a.recordId === recordId).map(access => ({ persona: p, user: p.user, access })))
export const isShared = (recordId: string) => openers(recordId).length > 1
/** The other parents of a child. Empty for anyone who isn't the child's parent. */
export const coParents = (recordId: string, userId: string) => {
  const parents = openers(recordId).filter(o => o.access.relation === 'parent')
  return parents.some(o => o.user.id === userId) ? parents.filter(o => o.user.id !== userId) : []
}

let kept: Record<string, ByRecord<unknown>> = {}
export const resetKept = () => { kept = {} }

/** Like useState, by record, but a shared record's part is still there for the next person who signs in. */
export function useKept<T>(name: string, start: () => ByRecord<T>) {
  const state = useState<ByRecord<T>>(() => Object.fromEntries(Object.entries(start()).map(([id, v]) => [id, (kept[name]?.[id] as T | undefined) ?? v])))
  const [value] = state
  useEffect(() => { kept[name] = { ...kept[name], ...Object.fromEntries(Object.entries(value).filter(([id]) => isShared(id))) } }, [name, value])
  return state
}

/**
 * A child's contact details, as one parent may see them. Each parent gave the
 * clinic their own, so where the record holds the other parent's, it shows
 * this parent's instead. Printing, downloads and check-in use this too.
 */
export function contactFor(recordId: string, viewer: Persona): RecordData['patient'] {
  const p = records[recordId].patient, mine = records[viewer.access[0].recordId].patient
  const theirs = coParents(recordId, viewer.user.id).map(o => records[o.persona.access[0].recordId].patient)
  const pick = (k: 'phone' | 'email' | 'address') => (theirs.some(o => o[k] === p[k]) ? mine[k] : p[k])
  return theirs.length ? { ...p, phone: pick('phone'), email: pick('email'), address: pick('address') } : p
}
