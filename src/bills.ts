/**
 * Bills, estimates and simulated payments. Nothing here contacts a payment
 * service or handles a card number: the saved card is made up. A live portal
 * would replace `pay` with a hosted page from a payment processor.
 */
import type { Access } from './data/households'
import type { Statement } from './data/patient'
import { DEMO_NOW } from './lib'

export const sum = (list: { youOwe: number }[]) => cents(list.reduce((n, s) => n + s.youOwe, 0))
const cents = (n: number) => Math.round(n * 100) / 100
export const dueBills = (list: Statement[]) => list.filter(s => s.status === 'Due')

/** The due bills this account is asked to pay. A child's bill names one parent, so the other isn't told they owe it. */
export const owedBy = (userId: string, list: Statement[]) => dueBills(list).filter(s => !s.billTo || s.billTo === userId)

export interface Installment { date: string; amount: number }
/** Equal monthly payments, the first today. Any odd cents go on the first, so the total is exact. */
export function schedule(total: number, months: number, from = DEMO_NOW): Installment[] {
  const all = Math.round(total * 100), each = Math.floor(all / months)
  return Array.from({ length: months }, (_, i) => {
    // The same day each month, or the month's last day when it's shorter.
    const last = new Date(from.getFullYear(), from.getMonth() + i + 1, 0).getDate()
    const d = new Date(from.getFullYear(), from.getMonth() + i, Math.min(from.getDate(), last))
    const p = (n: number) => String(n).padStart(2, '0')
    return { date: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, amount: (each + (i === 0 ? all - each * months : 0)) / 100 }
  })
}
export const MIN_MONTHLY = 10
/** Two to six months, with at least $10 a month. */
export const planMonths = (total: number) => [2, 3, 4, 5, 6].filter(m => total / m >= MIN_MONTHLY)

/** A caregiver can pay a bill, but a plan is an agreement, so only the person who owes it (or a child's parent) can start one. */
export const canPlan = (access: Access) => access.relation !== 'caregiver'

/** In memory only. `by` is the name of whoever paid. `plan` holds every installment; the first is paid. */
export interface Payment { id: string; date: string; amount: number; bills: string[]; by: string; plan?: Installment[] }
export const planLeft = (p: Payment) => cents((p.plan ?? []).slice(1).reduce((n, i) => n + i.amount, 0))
/** A record's bills after its payments. */
export function settle(list: Statement[], payments: Payment[]): Statement[] {
  return list.map(s => {
    const p = payments.find(x => x.bills.includes(s.id))
    return p ? { ...s, status: p.plan ? 'Plan' : 'Paid' } : s
  })
}

/** Made-up prices. A real estimate comes from the insurance company for one person's plan. */
export interface Estimate { id: string; type: string; charge: number; low: number; high: number; why: 'preventive' | 'visit' | 'specialist' | 'lab' }
const ADULT: Estimate[] = [
  { id: 'physical', type: 'Annual physical', charge: 240, low: 0, high: 0, why: 'preventive' },
  { id: 'follow-up', type: 'Follow-up visit', charge: 165, low: 25, high: 45, why: 'visit' },
  { id: 'sick', type: 'Sick visit', charge: 145, low: 25, high: 45, why: 'visit' },
  { id: 'endo', type: 'Endocrinology follow-up', charge: 215, low: 40, high: 60, why: 'specialist' },
  { id: 'a1c', type: 'A1c blood test', charge: 48, low: 0, high: 12, why: 'lab' },
]
const CHILD: Estimate[] = [
  { id: 'well-child', type: 'Well-child visit', charge: 210, low: 0, high: 0, why: 'preventive' },
  { id: 'sick', type: 'Sick visit', charge: 145, low: 25, high: 45, why: 'visit' },
  { id: 'sports', type: 'Sports physical', charge: 75, low: 20, high: 35, why: 'visit' },
]
export const estimatesFor = (pcpId: string) => (pcpId === 'shah' ? CHILD : ADULT)
export const ESTIMATE_TYPES = [...new Set([...ADULT, ...CHILD].map(e => e.type))]
