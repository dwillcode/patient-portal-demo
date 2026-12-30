import { createContext, useContext, useEffect, useMemo, useState, type ReactNode, type SetStateAction } from 'react'
import { canOpen, records, type Access, type Persona, type RecordData, type Section } from './data/households'
import type { Appointment, Thread } from './data/patient'
import { contactFor, useKept } from './kept'
import { readBundle } from './fhir/results'
import { audit, type AuditAction } from './security/audit'
import { tr, type Who } from './i18n'
import { useConfig } from './config/live'
import { readdress } from './nav'
import { newCheckIn, type CheckInAnswers } from './visits'
import type { Share } from './portable'
import { effective, needsOf, timingOf, writtenOf, useChoices } from './choices'
import { startingReadings, type Reading } from './readings'
import { tidyNeeds } from './needs'
import type { Asked } from './views/Helper'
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

function usePortalState(account: Persona) {
  const choices = useChoices()
  const persona = useMemo(() => effective(account, choices), [account, choices])
  const { features } = useConfig()
  const [recordId, setRecordId] = useState(persona.access[0].recordId)
  const [appts, setAppts] = useKept('visits', () => byRecord(persona, d => d.appointments))
  const [threadsBy, setThreadsBy] = useKept('messages', () => byRecord(persona, d => d.threads))
  /** How many messages of each conversation this person has seen. Each account has its own, so one parent reading doesn't hide it from the other. */
  const [readBy, setReadBy] = useKept(`read/${persona.user.id}`, () => byRecord<Record<string, number>>(persona, () => ({})))
  const [refillsBy, setRefillsBy] = useKept('refills', () => byRecord<Record<string, string>>(persona, () => ({})))
  /** Visit lists in progress, by visit. In memory only, so they're gone at sign-out. */
  const [visitLists, setVisitLists] = useState<Record<string, PrepLine[]>>({})
  /** Check-in answers and requests for an earlier time, by visit. Also in memory only. */
  const [checkIns, setCheckIns] = useState<Record<string, CheckInAnswers>>({})
  const [waitlist, setWaitlist] = useState<Record<string, 'waiting' | 'offered' | undefined>>({})
  /** Simulated share codes, by record. In memory only. */
  const [sharesBy, setSharesBy] = useState(() => byRecord<Share[]>(persona, () => []))
  /** Simulated payments, by record. */
  const [paymentsBy, setPaymentsBy] = useKept('payments', () => byRecord<Payment[]>(persona, () => []))
  /** Home readings and the simulated hospital connection, by record. In memory only. */
  const [readingsBy, setReadingsBy] = useState(() => Object.fromEntries(persona.access.map(a => [a.recordId, startingReadings[a.recordId] ?? []])) as ByRecord<Reading[]>)
  const [outsideBy, setOutsideBy] = useState(() => byRecord<boolean>(persona, () => false))
  /** Reports someone has opened since signing in, so Home stops calling them new. */
  const [seenReports, setSeenReports] = useState<string[]>([])
  /** Questions put to the helper, by record, and one being typed. In memory only. */
  const [askedBy, setAskedBy] = useState(() => byRecord<Asked[]>(persona, () => []))
  const [askText, setAskText] = useState('')
  /** Interpreters the clinic has confirmed. Simulated, in memory only. */
  const [confirmed, setConfirmed] = useState<string[]>([])
  const [toasts, setToasts] = useState<Toast[]>([])
  const [prefs, setPrefsState] = useState<Prefs>(() => { const p = loadPrefs(persona.user.id); applyPrefs(p); return p })
  const setPref = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefsState(p => { const next = { ...p, [k]: v }; savePrefs(persona.user.id, next); applyPrefs(next); return next })
  const resetPrefs = (d: Prefs) => { savePrefs(persona.user.id, d); applyPrefs(d); setPrefsState(d) }

  const access = persona.access.find(a => a.recordId === recordId)!
  const self = access.relation === 'self'
  /** Unreviewed results opened early by someone who chose to wait. */
  const [shownEarly, setShownEarly] = useState<string[]>([])
  const wait = timingOf(choices, persona.user.id) === 'reviewed'
  const waitingOn = (id: string) => (wait ? resultsFor(id).reports.filter(r => !r.reviewedBy && !shownEarly.includes(r.id)) : [])
  /** A record's results, without any this person is waiting on. Use this, not resultsFor, for anything on screen. */
  const resultsOf = (id: string) => {
    const all = resultsFor(id), waiting = waitingOn(id)
    if (!waiting.length) return all
    const held = new Set(waiting.flatMap(r => r.results.map(o => o.id)))
    return { ...all, reports: all.reports.filter(r => !waiting.includes(r)), observations: all.observations.filter(o => !held.has(o.id)) }
  }
  /** The open record. Waiting results are taken out here, so printing, downloading and sharing leave them out too. */
  const data = useMemo((): RecordData => {
    const d = records[recordId], held = new Set(waitingOn(recordId).flatMap(r => [r.id, ...r.results.map(o => o.id)]))
    return {
      ...d, patient: contactFor(recordId, persona), highlight: (self && d.own) || d.highlight,
      bundle: held.size ? { ...d.bundle, entry: d.bundle.entry?.filter(e => !held.has((e.resource as { id?: string } | undefined)?.id ?? '')) } : d.bundle,
    }
  }, [recordId, self, wait, shownEarly, persona]) // eslint-disable-line react-hooks/exhaustive-deps

  /** Every visit this account may see. What a teen wrote when booking isn't part of that for a parent. */
  const visitsBy = useMemo(() => Object.fromEntries(persona.access.map(a => [a.recordId, a.level === 'limited'
    ? (appts[a.recordId] as Appointment[]).map(v => (v.noteBy && v.noteBy !== persona.user.name ? { ...v, note: undefined } : v)) : appts[a.recordId]])) as ByRecord<Appointment[]>, [appts, persona])
  /** Every conversation, marked unread for this person. */
  const threadsSeen = useMemo(() => Object.fromEntries(persona.access.map(({ recordId: id }) => [id, (threadsBy[id] as Thread[]).map(th => {
    const first = records[id].threads.find(f => f.id === th.id)
    const read = readBy[id][th.id] ?? (first ? first.messages.length - (first.unread ? 1 : 0) : 0)
    return { ...th, unread: th.messages.slice(read).some(m => m.from !== 'patient' || m.by !== persona.user.name) }
  })])) as ByRecord<Thread[]>, [threadsBy, readBy, persona])

  /** Every audit entry names who acted and whose record it touched. */
  const log = (action: AuditAction, resource: string, on = recordId) =>
    audit.record(persona.user.id, action, `Patient/${on}/${resource}`)
  const toast = (text: string) => {
    const id = Date.now() + Math.random()
    // The same words again replace the last ones, so they're read once and don't pile up.
    setToasts(t => [...t.filter(x => x.text !== text), { id, text }])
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
    canSee: (s: Section) => canOpen(access, s) && (s !== 'billing' || features.billing) && (s !== 'helper' || features.helper),
    results: resultsOf(recordId), resultsOf,
    waiting: waitingOn(recordId), showEarly: (id: string) => setShownEarly(l => [...l, id]),
    /** Whether this account can see one report right now: shared with them, and not waiting. */
    reportShown: (rec: string, report: string) => persona.access.some(a => a.recordId === rec && canOpen(a, 'results')) && resultsOf(rec).reports.some(r => r.id === report),
    appointments: visitsBy[recordId], setAppointments: scoped<Appointment[]>(setAppts),
    threads: threadsSeen[recordId], setThreads: scoped<Thread[]>(setThreadsBy),
    markRead: (id: string) => scoped<Record<string, number>>(setReadBy)(r => ({ ...r, [id]: threadsBy[recordId].find(th => th.id === id)?.messages.length ?? 0 })),
    refills: refillsBy[recordId], setRefills: scoped<Record<string, string>>(setRefillsBy),
    /** Every record's live appointments and threads, for the family snapshot on Home. */
    allAppointments: visitsBy, allThreads: threadsSeen,
    unreadBy: Object.fromEntries(Object.entries(threadsSeen).map(([k, ts]) => [k, !persona.access.some(a => a.recordId === k && canOpen(a, 'messages')) ? 0 : ts.filter(t => t.unread).length])) as Record<string, number>,
    visitLists, setVisitLists, setCheckIns,
    /** Check-ins, with any that someone else finished. Their answers aren't here, only that it's done. */
    checkIns: { ...Object.fromEntries(Object.values(visitsBy).flat().filter(v => v.checkedIn).map(v => [v.id, { ...newCheckIn(), done: true }])), ...checkIns } as Record<string, CheckInAnswers>, waitlist, setWaitlist,
    shares: sharesBy[recordId], setShares: scoped<Share[]>(setSharesBy),
    /** This person's own payments. Another's receipt isn't theirs to open. */
    payments: paymentsBy[recordId].filter(p => p.by === persona.user.name), otherPayments: paymentsBy[recordId].filter(p => p.by !== persona.user.name), setPayments: scoped<Payment[]>(setPaymentsBy),
    /** The record's bills with any payments counted. Use these, not data.statements. */
    statements: settle(data.statements, paymentsBy[recordId]),
    allPayments: paymentsBy, allRefills: refillsBy,
    seenReports, markSeen: (id: string) => setSeenReports(l => (l.includes(id) ? l : [...l, id])),
    readings: readingsBy[recordId], setReadings: scoped<Reading[]>(setReadingsBy),
    outsideOn: outsideBy[recordId], setOutsideOn: scoped<boolean>(setOutsideBy),
    asked: askedBy[recordId], setAsked: scoped<Asked[]>(setAskedBy), askText, setAskText,
    /** This person's contact choice with the open record's needs: what a new visit starts from. */
    savedNeeds: tidyNeeds({ ...needsOf(choices, recordId), textOnly: writtenOf(choices, persona.user.id) }),
    confirmed, confirmInterpreter: (key: string) => setConfirmed(l => (l.includes(key) ? l : [...l, key])),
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
