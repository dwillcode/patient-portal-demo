import { localeTag } from './i18n'

/** Date-only strings are treated as local dates, never UTC. */
export function toDate(s: string): Date {
  return new Date(s.length === 10 ? `${s}T00:00` : s)
}
export const fmtDate = (s: string) =>
  toDate(s).toLocaleDateString(localeTag(), { month: 'short', day: 'numeric', year: 'numeric' })
/** "December 2026", from 2026-12. */
export const fmtMonth = (ym: string) => toDate(`${ym}-01`).toLocaleDateString(localeTag(), { month: 'long', year: 'numeric' })
export const fmtDay = (s: string) =>
  toDate(s).toLocaleDateString(localeTag(), { weekday: 'long', month: 'long', day: 'numeric' })
export const fmtTime = (s: string) =>
  toDate(s).toLocaleTimeString(localeTag(), { hour: 'numeric', minute: '2-digit' })
/** Numbers such as lab values, in the reader's locale. */
export const num = (n: number) => n.toLocaleString(localeTag(), { maximumFractionDigits: 2 })
export const fmtDateTime = (s: string) => `${fmtDate(s)}, ${fmtTime(s)}`
export const money = (n: number) =>
  n.toLocaleString(localeTag(), { style: 'currency', currency: 'USD' })
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/** The demo's "today", so the synthetic timeline always reads the same way. */
export const DEMO_NOW = new Date('2026-12-17T10:00')

export function nowStamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
