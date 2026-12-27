import { createContext, useContext, useState, type ReactNode, type SetStateAction } from 'react'
import { canOpen, records, type Access, type Persona, type RecordData, type Section } from './data/households'
import type { Appointment, Thread } from './data/patient'
import { readBundle } from './fhir/results'
import { audit, type AuditAction } from './security/audit'

type Toast = { id: number; text: string }
type ByRecord<T> = Record<string, T>

const results = new Map<string, ReturnType<typeof readBundle>>()
/** Each record's FHIR bundle, read once through the same parser a live feed would use. */
export function resultsFor(recordId: string) {
  if (!results.has(recordId)) results.set(recordId, readBundle(records[recordId].bundle))
  return results.get(recordId)!
}

function byRecord<T>(persona: Persona, pick: (d: RecordData) => T): ByRecord<T> {
  return Object.fromEntries(persona.access.map(a => [a.recordId, pick(records[a.recordId])]))
}

function usePortalState(persona: Persona) {
  const [recordId, setRecordId] = useState(persona.access[0].recordId)
  const [appts, setAppts] = useState(() => byRecord(persona, d => d.appointments))
  const [threadsBy, setThreadsBy] = useState(() => byRecord(persona, d => d.threads))
  const [refillsBy, setRefillsBy] = useState(() => byRecord<Record<string, string>>(persona, () => ({})))
  const [toasts, setToasts] = useState<Toast[]>([])
  const [timeoutMin, setTimeoutMin] = useState(5)

  const access = persona.access.find(a => a.recordId === recordId)!
  const data = records[recordId]
  const self = access.relation === 'self'

  /** Every audit entry names who acted and whose record it touched. */
  const log = (action: AuditAction, resource: string) =>
    audit.record(persona.user.id, action, `Patient/${recordId}/${resource}`)
  const toast = (text: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text }])
    window.setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500)
  }

  const scoped = <T,>(set: (fn: (all: ByRecord<T>) => ByRecord<T>) => void) => (v: SetStateAction<T>) =>
    set(all => ({ ...all, [recordId]: typeof v === 'function' ? (v as (p: T) => T)(all[recordId]) : v }))

  const switchRecord = (id: string) => {
    const next = persona.access.find(a => a.recordId === id)
    if (!next || id === recordId) return
    audit.record(persona.user.id, 'RECORD_SWITCHED', `Patient/${id}`)
    setRecordId(id)
    toast(next.relation === 'self' ? 'Now viewing your own record.' : `Now viewing ${records[id].patient.name}'s record.`)
  }

  return {
    persona, access, data, recordId, self, switchRecord,
    /** "Your" for your own record, "Evelyn's" for someone else's. */
    whose: self ? 'Your' : `${data.patient.preferred}'s`,
    canSee: (s: Section) => canOpen(access, s),
    results: resultsFor(recordId),
    appointments: appts[recordId] as Appointment[], setAppointments: scoped<Appointment[]>(setAppts),
    threads: threadsBy[recordId] as Thread[], setThreads: scoped<Thread[]>(setThreadsBy),
    refills: refillsBy[recordId], setRefills: scoped<Record<string, string>>(setRefillsBy),
    unreadBy: Object.fromEntries(Object.entries(threadsBy).map(([k, ts]) => [k, ts.filter(t => t.unread).length])) as Record<string, number>,
    toasts, toast, log, timeoutMin, setTimeoutMin,
  }
}

type Portal = ReturnType<typeof usePortalState>
const Ctx = createContext<Portal | null>(null)

export function PortalProvider({ persona, children }: { persona: Persona; children: ReactNode }) {
  const value = usePortalState(persona)
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePortal(): Portal {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePortal must be used inside PortalProvider')
  return v
}

export type { Access }
