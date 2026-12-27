import type { Appointment } from '../data/patient'
import type { Flag } from './results'

/**
 * Follow-up tracking for a result, worked out from the appointments that
 * name it. It stays open until a linked visit is done.
 */
export type FollowUp =
  | { kind: 'not-needed' }
  | { kind: 'suggested' }
  | { kind: 'booked'; appt: Appointment }
  | { kind: 'done'; appt: Appointment }
  | { kind: 'cancelled'; appt: Appointment }

export function followUpFor(resultId: string, flag: Flag, appts: Appointment[]): FollowUp {
  const linked = appts.filter(a => a.resultIds?.includes(resultId)).sort((a, b) => b.start.localeCompare(a.start))
  const booked = linked.filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))[0]
  if (booked) return { kind: 'booked', appt: booked }
  const done = linked.find(a => a.status === 'Completed')
  if (done) return { kind: 'done', appt: done }
  const cancelled = linked.find(a => a.status === 'Cancelled')
  if (cancelled) return { kind: 'cancelled', appt: cancelled }
  return flag === 'normal' ? { kind: 'not-needed' } : { kind: 'suggested' }
}

/** Steps shown in the tracker: released, booked, visit done. */
export function trackerStep(f: FollowUp): 1 | 2 | 3 {
  return f.kind === 'done' ? 3 : f.kind === 'booked' ? 2 : 1
}

export const isOpen = (f: FollowUp) => f.kind === 'suggested' || f.kind === 'booked' || f.kind === 'cancelled'
