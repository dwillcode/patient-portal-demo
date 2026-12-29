import { createContext, useContext, useEffect, useState, type ReactNode, type SetStateAction } from 'react'
import { canOpen, records, type Access, type Persona, type RecordData, type Section } from './data/households'
import type { Appointment, Thread } from './data/patient'
import { readBundle } from './fhir/results'
import { audit, type AuditAction } from './security/audit'
import { tr, type Who } from './i18n'
import { useConfig } from './config/live'
import { readdress } from './nav'
import type { CheckInAnswers } from './visits'
import type { Share } from './portable'
import { settle, type Payment } from './bills'
import type { PrepLine } from './views/VisitPrep'
import { applyPrefs, loadPrefs, osPrefersReducedMotion, savePrefs, type Prefs } from './prefs'

type Toast = { id: number; text: string }
type ByRecord<T> = Record<string, T>

const results = new Map<string, ReturnType<typeof readBundle>>()
/** Each record's FHIR bundle, read once through the same parser a live feed would use. */
/** Pending toast dismissals, so they can be cancelled when the app (or a test) shuts down. */
const toastTimers = new Set<number>()
export function clearToastTimers() { toastTimers.forEach(h => clearTimeout(h)); toastTimers.clear() }

export function resultsFor(recordId: string) {
  if (!results.has(recordId)) results.set(recordId, readBundle(records[recordId].bundle))
  return results.get(recordId)!
}

function byRecord<T>(persona: Persona, pick: (d: RecordData) => T): ByRecord<T> {
  return Object.fromEntries(persona.access.map(a => [a.recordId, pick(records[a.recordId])]))
}

function usePortalState(persona: Persona) {
  const { features } = useConfig()
  const [recordId, setRecordId] = useState(persona.access[0].recordId)
  const [appts, setAppts] = useState(() => byRecord(persona, d => d.appointments))
  const [threadsBy, setThreadsBy] = useState(() => byRecord(persona, d => d.threads))
  const [refillsBy, setRefillsBy] = useState(() => byRecord<Record<string, string>>(persona, () => ({})))
  /** Visit lists in progress, by visit. In memory only, so they're gone at sign-out. */
  const [visitLists, setVisitLists] = useState<Record<string, PrepLine[]>>({})
  /** Check-in answers and requests for an earlier time, by visit. Also in memory only. */
  const [checkIns, setCheckIns] = useState<Record<string, CheckInAnswers>>({})
  const [waitlist, setWaitlist] = useState<Record<string, 'waiting' | 'offered' | undefined>>({})
  /** Simulated share codes, by record. In memory only. */
  const [sharesBy, setSharesBy] = useState(() => byRecord<Share[]>(persona, () => []))
  /** Simulated payments, by record. In memory only. */
  const [paymentsBy, setPaymentsBy] = useState(() => byRecord<Payment[]>(persona, () => []))
  const [toasts, setToasts] = useState<Toast[]>([])
  const [prefs, setPrefsState] = useState<Prefs>(() => { const p = loadPrefs(persona.user.id); applyPrefs(p); return p })
  const setPref = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefsState(p => { const next = { ...p, [k]: v }; savePrefs(persona.user.id, next); applyPrefs(next); return next })
  const resetPrefs = (d: Prefs) => { savePrefs(persona.user.id, d); applyPrefs(d); setPrefsState(d) }

  const access = persona.access.find(a => a.recordId === recordId)!
  const data = records[recordId]
  const self = access.relation === 'self'

  /** Every audit entry names who acted and whose record it touched. */
  const log = (action: AuditAction, resource: string) =>
    audit.record(persona.user.id, action, `Patient/${recordId}/${resource}`)
  const toast = (text: string) => {
    const id = Date.now() + Math.random()
    setToasts(t => [...t, { id, text }])
    const h = window.setTimeout(() => { toastTimers.delete(h); setToasts(t => t.filter(x => x.id !== id)) }, 4500)
    toastTimers.add(h)
  }

  const scoped = <T,>(set: (fn: (all: ByRecord<T>) => ByRecord<T>) => void) => (v: SetStateAction<T>) =>
    set(all => ({ ...all, [recordId]: typeof v === 'function' ? (v as (p: T) => T)(all[recordId]) : v }))

  /** Opens the record an address names. For a choice made on screen, use chooseRecord. */
  const switchRecord = (id: string) => {
    const next = persona.access.find(a => a.recordId === id)
    if (!next || id === recordId) return
    audit.record(persona.user.id, 'RECORD_SWITCHED', `Patient/${id}`)
    setRecordId(id)
    toast(next.relation === 'self' ? tr().toast.own : tr().toast.other(records[id].patient.name))
  }

  /** Opens a record someone picked by hand, and makes the address name it too. */
  const chooseRecord = (id: string) => {
    if (id === recordId || !persona.access.some(a => a.recordId === id)) return
    readdress(id)
    switchRecord(id)
  }

  return {
    persona, access, data, recordId, self, switchRecord, chooseRecord,
    /** Whose record is open, for wording like "Your result" or "Evelyn's result" in any language. */
    who: { self, name: data.patient.preferred } as Who,
    /** Allowed for this account and turned on by the practice. */
    canSee: (s: Section) => canOpen(access, s) && (s !== 'billing' || features.billing),
    results: resultsFor(recordId),
    appointments: appts[recordId] as Appointment[], setAppointments: scoped<Appointment[]>(setAppts),
    threads: threadsBy[recordId] as Thread[], setThreads: scoped<Thread[]>(setThreadsBy),
    refills: refillsBy[recordId], setRefills: scoped<Record<string, string>>(setRefillsBy),
    /** Every record's live appointments and threads, for the family snapshot on Home. */
    allAppointments: appts as ByRecord<Appointment[]>, allThreads: threadsBy as ByRecord<Thread[]>,
    unreadBy: Object.fromEntries(Object.entries(threadsBy).map(([k, ts]) => [k, ts.filter(t => t.unread).length])) as Record<string, number>,
    visitLists, setVisitLists, checkIns, setCheckIns, waitlist, setWaitlist,
    shares: sharesBy[recordId], setShares: scoped<Share[]>(setSharesBy),
    payments: paymentsBy[recordId], setPayments: scoped<Payment[]>(setPaymentsBy),
    /** The record's bills with any payments counted. Use these, not data.statements. */
    statements: settle(data.statements, paymentsBy[recordId]),
    allPayments: paymentsBy,
    toasts, toast, log, prefs, setPref, resetPrefs,
    timeoutMin: prefs.timeoutMin,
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

/**
 * Whether charts may animate: only when neither the device (prefers-reduced-motion)
 * nor the portal's own Reduce motion setting asks for less motion. Follows
 * either one changing while the page is open.
 */
export function useMotionOK(): boolean {
  const { prefs } = usePortal()
  const [osReduce, setOsReduce] = useState(osPrefersReducedMotion)
  useEffect(() => {
    let mq: MediaQueryList
    try { mq = matchMedia('(prefers-reduced-motion: reduce)') } catch { return }
    const on = () => setOsReduce(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return !prefs.reduceMotion && !osReduce
}
