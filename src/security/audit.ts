/**
 * Tamper-evident audit log (HIPAA Security Rule §164.312(b) audit controls,
 * §164.312(c) integrity). Each entry stores the SHA-256 of the previous
 * entry, so editing or deleting any past entry breaks the chain.
 * In production this would be written server-side to append-only storage;
 * here it lives in memory for the length of the demo session.
 */
export type AuditAction =
  | 'SIGN_IN_STARTED' | 'MFA_SUCCESS' | 'MFA_FAILED' | 'MFA_LOCKED'
  | 'VIEW' | 'PHI_REVEAL' | 'MESSAGE_SENT' | 'APPOINTMENT_BOOKED'
  | 'APPOINTMENT_CANCELLED' | 'FOLLOWUP_COMPLETED' | 'REFILL_REQUESTED' | 'ATTACHMENT_REJECTED'
  | 'RECORD_SWITCHED' | 'SESSION_EXTENDED' | 'SESSION_TIMEOUT' | 'SIGN_OUT' | 'LANGUAGE_CHANGED' | 'FAMILY_VIEW'
  | 'APPOINTMENT_MOVED' | 'WAITLIST_JOINED' | 'WAITLIST_LEFT' | 'EARLIER_TIME_TAKEN' | 'CALENDAR_SAVED' | 'CALENDAR_OPENED' | 'CHECKIN_STARTED' | 'CHECKIN_SENT' | 'VISIT_SUMMARY_OPENED' | 'VISIT_SUMMARY_PRINTED'
  | 'RECORD_PRINTED' | 'RECORD_DOWNLOADED' | 'SHARE_CREATED' | 'SHARE_OPENED' | 'SHARE_STOPPED' | 'SHARE_EXPIRED' | 'PAYMENT_MADE' | 'PAYMENT_PLAN_STARTED'
  | 'VIDEO_JOINED' | 'VIDEO_LEFT' | 'OUTSIDE_CONNECTED' | 'OUTSIDE_DISCONNECTED' | 'READING_ADDED'
  | 'NEEDS_CHANGED' | 'INTERPRETER_CONFIRMED' | 'SHARING_CHANGED' | 'SHARING_STOPPED' | 'RESULTS_TIMING_CHANGED' | 'PHARMACY_CHANGED' | 'REMINDERS_CHANGED'
  | 'HELPER_ASKED' | 'ACCESS_PROBLEM_REPORTED' | 'VISIT_LIST_STARTED' | 'URGENT_NOTICE_SHOWN'

export interface AuditEntry {
  seq: number
  ts: string
  actor: string
  action: AuditAction
  resource: string
  prevHash: string
  hash: string
}

const GENESIS = '0'.repeat(64)

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('')
}

const body = (e: Omit<AuditEntry, 'hash'>) =>
  JSON.stringify([e.seq, e.ts, e.actor, e.action, e.resource, e.prevHash])

export class AuditLog {
  private entries: AuditEntry[] = []
  private queue: Promise<void> = Promise.resolve()
  private listeners = new Set<() => void>()

  /** Appends in order even when called rapidly from many components. */
  record(actor: string, action: AuditAction, resource: string, now = new Date()): Promise<void> {
    this.queue = this.queue.then(async () => {
      const prev = this.entries.at(-1)
      const draft = {
        seq: (prev?.seq ?? 0) + 1,
        ts: now.toISOString(),
        actor, action, resource,
        prevHash: prev?.hash ?? GENESIS,
      }
      const entry = { ...draft, hash: await sha256Hex(body(draft)) }
      this.entries = [...this.entries, entry]
      this.listeners.forEach(l => l())
    })
    return this.queue
  }

  /** Done when everything recorded so far has been written. */
  settled(): Promise<void> { return this.queue }

  list(): readonly AuditEntry[] { return this.entries }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }

  /** Returns the sequence number of the first broken link, or null if intact. */
  static async verify(entries: readonly AuditEntry[]): Promise<number | null> {
    let prevHash = GENESIS
    for (const e of entries) {
      if (e.prevHash !== prevHash) return e.seq
      const { hash, ...rest } = e
      if ((await sha256Hex(body(rest))) !== hash) return e.seq
      prevHash = hash
    }
    return null
  }

  clear() { this.entries = []; this.listeners.forEach(l => l()) }
}

export const audit = new AuditLog()
