/**
 * The only code that writes portal settings. One shared draft, a history that
 * only grows, and the published settings the portal reads.
 *
 * DEMO: this lives in the browser, so the role checks show the rules but
 * can't enforce them. In a real deployment each function here is a request to
 * a server that checks the signed-in person's role itself.
 */
import { useSyncExternalStore } from 'react'
import { DRAFT_KEY, PUBLISHED_KEY, publishedConfig } from '../config/live'
import { cleanText } from '../security/clean'
import { check, DEFAULT_CONFIG, parseConfig, sameConfig, shape, tidy, type PortalConfig } from '../config/schema'
import type { Staff } from './staff'

export const HISTORY_KEY = 'ppd.config.history'
export const MAX_REASON = 200

export interface Draft {
  /** Changes on every save, so a decision applies only to the draft that was on screen. */
  id: string
  config: PortalConfig
  editors: string[]
  status: 'editing' | 'submitted'
  reason: string
  sentBy: string
  /** Why an approver sent it back. */
  note: string
}
export interface Version {
  rev: number
  at: string
  by: string
  sentBy: string
  reason: string
  /** The publisher also made some of the changes, so nobody else checked those. */
  noSecondCheck: boolean
  config: PortalConfig
}
export interface AdminState { published: PortalConfig; draft: Draft | null; history: Version[] }

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const text = (v: unknown) => (typeof v === 'string' ? cleanText(v, MAX_REASON) : '')
const read = (key: string): unknown => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null } }

function readDraft(): Draft | null {
  const raw = read(DRAFT_KEY)
  if (!isObj(raw)) return null
  const config = shape(raw.config)
  if (!config || typeof raw.id !== 'string') return null
  return {
    id: raw.id, config, editors: Array.isArray(raw.editors) ? raw.editors.filter(e => typeof e === 'string') : [],
    status: raw.status === 'submitted' ? 'submitted' : 'editing', reason: text(raw.reason), sentBy: text(raw.sentBy), note: text(raw.note),
  }
}
function readHistory(): Version[] {
  const raw = read(HISTORY_KEY)
  return (Array.isArray(raw) ? raw : []).flatMap((v): Version[] => {
    const config = isObj(v) ? parseConfig(v.config) : null
    if (!config || typeof v.rev !== 'number' || typeof v.at !== 'string' || Number.isNaN(Date.parse(v.at))) return []
    return [{ rev: v.rev, at: v.at, by: text(v.by), sentBy: text(v.sentBy), reason: text(v.reason), noSecondCheck: v.noSecondCheck === true, config }]
  })
}
const load = (): AdminState => ({ published: publishedConfig(), draft: readDraft(), history: readHistory() })

const listeners = new Set<() => void>()
let mark: string | undefined
let state: AdminState
export function getState(): AdminState {
  let m = ''
  try { m = [PUBLISHED_KEY, DRAFT_KEY, HISTORY_KEY].map(k => localStorage.getItem(k)).join('|') } catch { /* storage blocked */ }
  if (m !== mark) { mark = m; state = load() }
  return state
}
const subscribe = (fn: () => void) => {
  listeners.add(fn)
  window.addEventListener('storage', fn)
  return () => { listeners.delete(fn); window.removeEventListener('storage', fn) }
}
export const useAdmin = () => useSyncExternalStore(subscribe, getState)

/** An empty string means it worked; otherwise, what to tell the person. */
type Result = string
const NOT_SAVED = "Your browser didn't save that. Storage may be full or blocked."
const MOVED = 'This draft changed while you were looking at it. Check it again.'

/** Writes everything or, if any part fails, puts back what was there. */
function write(entries: [string, unknown][]): Result {
  const before: [string, string | null][] = []
  try {
    for (const [k, v] of entries) {
      before.push([k, localStorage.getItem(k)])
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v))
    }
    return ''
  } catch {
    try { for (const [k, v] of before) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } } catch { /* storage blocked */ }
    return NOT_SAVED
  } finally { listeners.forEach(l => l()) }
}

/** Saves a change to the shared draft. Any change takes a sent draft back out of approval. */
export function edit(user: Staff, fn: (c: PortalConfig) => PortalConfig): Result {
  const { published, draft } = getState()
  const config = fn(draft?.config ?? published)
  if (sameConfig(config, published) && !check(config).length) return write([[DRAFT_KEY, null]])
  const next: Draft = {
    id: crypto.randomUUID(), config, editors: [...new Set([...(draft?.editors ?? []), user.id])],
    status: 'editing', reason: draft?.reason ?? '', sentBy: '', note: draft?.note ?? '',
  }
  return write([[DRAFT_KEY, next]])
}

export function send(user: Staff, id: string, reason: string): Result {
  const { draft } = getState()
  if (!draft || draft.id !== id) return MOVED
  if (check(draft.config).length) return 'Fix the problems listed first.'
  const why = cleanText(reason, MAX_REASON).trim()
  if (why.length < 3) return 'Say why you are making these changes.'
  return write([[DRAFT_KEY, { ...draft, id: crypto.randomUUID(), status: 'submitted', reason: why, sentBy: user.id, note: '' }]])
}

export function sendBack(user: Staff, id: string, note: string): Result {
  const { draft } = getState()
  if (user.role !== 'Approver') return 'Only an approver can do that.'
  if (!draft || draft.id !== id || draft.status !== 'submitted') return MOVED
  const why = cleanText(note, MAX_REASON).trim()
  if (why.length < 3) return 'Say what needs to change.'
  return write([[DRAFT_KEY, { ...draft, id: crypto.randomUUID(), status: 'editing', sentBy: '', note: why }]])
}

/** An approver's own unsent draft can go straight out. Anyone else's has to be sent for approval first. */
export const canPublish = (user: Staff, d: Draft) => user.role === 'Approver' && (d.status === 'submitted' || d.editors.every(e => e === user.id))

export function publish(user: Staff, id: string, reason: string, now = new Date()): Result {
  const { draft, history } = getState()
  if (user.role !== 'Approver') return 'Only an approver can publish.'
  if (!draft || draft.id !== id) return MOVED
  if (!canPublish(user, draft)) return 'This draft has not been sent for approval yet.'
  if (check(draft.config).length) return 'Fix the problems listed first.'
  const why = draft.status === 'submitted' ? draft.reason : cleanText(reason, MAX_REASON).trim()
  if (why.length < 3) return 'Say why you are making these changes.'
  const config = tidy(draft.config)
  const version: Version = {
    rev: Math.max(0, ...history.map(h => h.rev)) + 1, at: now.toISOString(), by: user.id, sentBy: draft.sentBy, reason: why,
    noSecondCheck: draft.editors.includes(user.id), config,
  }
  return write([[HISTORY_KEY, [...history, version]], [PUBLISHED_KEY, config], [DRAFT_KEY, null]])
}

export const discard = (): Result => write([[DRAFT_KEY, null]])

/** Makes a new draft from an earlier version. Nothing in the history is removed. */
export function restore(user: Staff, rev: number): Result {
  const { published, history } = getState()
  const config = rev === 0 ? DEFAULT_CONFIG : history.find(h => h.rev === rev)?.config
  if (!config) return 'That version is no longer here.'
  if (sameConfig(config, published)) return 'Those settings are already live.'
  return write([[DRAFT_KEY, {
    id: crypto.randomUUID(), config, editors: [user.id], status: 'editing', sentBy: '', note: '',
    reason: rev === 0 ? 'Go back to the original settings' : `Go back to version ${rev}`,
  } satisfies Draft]])
}

export const resetDemo = (): Result => write([[PUBLISHED_KEY, null], [DRAFT_KEY, null], [HISTORY_KEY, null]])
