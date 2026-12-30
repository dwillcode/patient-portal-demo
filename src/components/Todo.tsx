import { useId } from 'react'
import { owedBy, settle, sum } from '../bills'
import { wholeCare } from '../choices'
import { useConfig } from '../config/live'
import { canOpen, records, type Section } from '../data/households'
import { followUpFor } from '../fhir/followup'
import type { ReportView } from '../fhir/results'
import { useT, type Who } from '../i18n'
import { DEMO_NOW, fmtDate, fmtDay, fmtTime, money } from '../lib'
import { link } from '../nav'
import { usePortal } from '../store'
import { canCheckIn } from '../visits'
import { AddToCalendar } from './AddToCalendar'
import { providerById } from './Provider'

/** How long an unopened result counts as new. */
const NEW_DAYS = 90
export const newReports = (reports: ReportView[], seen: string[]) =>
  reports.filter(r => r.date === reports[0].date && !seen.includes(r.id) && DEMO_NOW.getTime() - new Date(r.date).getTime() < NEW_DAYS * 86_400_000)

type Kind = 'result' | 'message' | 'checkin' | 'renewal' | 'followup' | 'bill' | 'reminder' | 'visit'
export interface Todo { id: string; kind: Kind; text: string; detail?: string; href: string; cta: string }

/**
 * What's new or needs doing on one record, most pressing first, and nothing
 * else: a part with no news isn't listed. An item goes away once it's handled.
 * Only parts this account can open are looked at. The next visit comes last,
 * for reference, and isn't counted.
 */
export function useTodos(): (recordId: string) => { items: Todo[]; count: number } {
  const { persona, allAppointments, allThreads, allPayments, allRefills, resultsOf, seenReports, checkIns } = usePortal()
  const { features } = useConfig()
  const { t, td } = useT()
  const x = t.todo, c = t.cta
  return id => {
    const a = persona.access.find(p => p.recordId === id)!
    const d = records[id]
    const who: Who = { self: a.relation === 'self', name: d.patient.preferred }
    const see = (s: Section) => canOpen(a, s)
    const go = (route: string, item?: string) => link(route, item, persona.access.length > 1 ? id : undefined)
    const visits = allAppointments[id]
    const items: Todo[] = []
    const add = (kind: Kind, key: string, text: string, href: string, cta: string, detail?: string) => items.push({ id: `${kind}-${key}`, kind, text, detail, href, cta })

    if (see('results')) {
      const { reports } = resultsOf(id)
      const fresh = newReports(reports, seenReports)
      if (fresh.length === 1) add('result', fresh[0].id, x.result(td(fresh[0].name)), go('results', fresh[0].id), c.viewResult, fmtDate(fresh[0].date))
      else if (fresh.length) add('result', 'all', x.results(fresh.length), go('results'), c.viewResults, fmtDate(fresh[0].date))
    }
    if (see('messages')) for (const th of allThreads[id].filter(m => m.unread)) add('message', th.id, (m => (m.from === 'patient' && m.by ? x.messageBy(m.by, td(providerById(th.providerId)?.name ?? '')) : x.message(td(providerById(th.providerId)?.name ?? ''))))(th.messages.at(-1)!), go('messages', th.id), c.readMessage, th.subject)
    const next = see('appointments') ? visits.filter(v => v.status === 'Upcoming').sort((p, q) => p.start.localeCompare(q.start))[0] : undefined
    const checkIn = !!next && features.checkIn && wholeCare(a) && canCheckIn(next) && !checkIns[next.id]?.done
    if (next && checkIn) add('checkin', next.id, t.visit.openH, go('appointments', `checkin-${next.id}`), checkIns[next.id] ? t.visit.finish : t.visit.checkIn, `${td(next.type)}, ${fmtDay(next.start)}`)
    if (see('medications')) for (const m of d.medications.filter(m => m.refillsLeft === 0 && !allRefills[id][m.id])) add('renewal', m.id, x.renewal(td(m.name)), go('medications', m.id), c.requestRenewal)
    if (see('results')) {
      const n = resultsOf(id).reports.flatMap(r => r.results).filter(r => ['suggested', 'cancelled'].includes(followUpFor(r.id, r.flag, visits).kind)).length
      if (n) add('followup', 'all', x.followUps(n), go('results'), x.seeFollowUps)
    }
    if (features.billing && see('billing')) {
      const bills = owedBy(persona.user.id, settle(d.statements, allPayments[id]))
      if (bills.length) add('bill', 'due', x.bill(money(sum(bills))), go('billing', bills.length === 1 ? bills[0].id : undefined), bills.length === 1 ? c.viewBill : c.viewBilling, t.home.visitOn(who, fmtDate(bills[0].date)))
    }
    if (see('record')) for (const g of d.summary.careGaps) add('reminder', g.label.replace(/\W+/g, '-'), x.reminder(td(g.label)), go('record'), c.viewReminders, td(g.due))
    const count = items.length
    if (next && !checkIn) add('visit', next.id, x.visit(fmtDay(next.start)), go('appointments', next.id), c.viewVisit, `${fmtTime(next.start)}, ${td(next.type)}`)
    return { items, count }
  }
}

/** One line: a single link whose spoken name is the action, the person, then the facts (WCAG 2.5.3). */
function Item({ todo, person }: { todo: Todo; person?: string }) {
  const id = useId()
  return (
    <li>
      <a className="todo-item" data-todo={todo.kind} href={todo.href} aria-labelledby={[`${id}c`, person && `${id}p`, `${id}t`, todo.detail && `${id}d`].filter(Boolean).join(' ')}>
        <span className="todo-text"><strong id={`${id}t`}>{todo.text}</strong>{todo.detail && <> <span className="muted small" id={`${id}d`}>{todo.detail}</span></>}</span>
        {person && <span className="sr" id={`${id}p`}>{person}</span>}
        <span className="todo-cta" id={`${id}c`}>{todo.cta}</span>
      </a>
    </li>
  )
}

export function TodoList({ items, count, person }: { items: Todo[]; count: number; person?: string }) {
  const { t } = useT()
  // A visit that's booked is good to know, not something to do, so it isn't numbered.
  const steps = items.filter(i => i.kind !== 'visit'), visits = items.filter(i => i.kind === 'visit')
  return (
    <>
      {count === 0 && <p className="muted todo-none">{t.todo.nothing}</p>}
      {steps.length > 0 && <ol className="todo">{steps.map(i => <Item key={i.id} todo={i} person={person} />)}</ol>}
      {visits.length > 0 && <ul className="todo later" role="list">{visits.map(i => <Item key={i.id} todo={i} person={person} />)}</ul>}
    </>
  )
}

/** Buttons that start something for one record. The message button says who it goes to and, for someone else, who it's about. */
export function QuickActions({ recordId }: { recordId: string }) {
  const { persona } = usePortal()
  const { features } = useConfig()
  const { t, td } = useT()
  const a = persona.access.find(p => p.recordId === recordId)!
  const { pcpId, preferred, dob } = records[recordId].patient
  const about = a.relation === 'self' ? undefined : preferred
  const rec = persona.access.length > 1 ? recordId : undefined
  // Two patients can share a name, so the spoken name has the date of birth too.
  const which = about && <span className="sr">, {t.dob(fmtDate(dob))}</span>
  return (
    <>
      {canOpen(a, 'messages') && <a className="btn ghost sm" data-quick="message" href={link('messages', `new-${pcpId}`, rec)}>{t.cta.messageTo(td(providerById(pcpId)!.name), about)}{which}</a>}
      {features.booking && canOpen(a, 'appointments') && <a className="btn ghost sm" data-quick="book" href={link('appointments', 'new', rec)}>{t.cta.bookFor(about)}{which}</a>}
    </>
  )
}

/** The next visit, for the person's own calendar. It goes last in a row, because its choices open below it. */
export function NextToCalendar({ recordId }: { recordId: string }) {
  const { persona, allAppointments } = usePortal()
  const { t } = useT()
  const a = persona.access.find(p => p.recordId === recordId)!
  const next = canOpen(a, 'appointments') ? allAppointments[recordId].filter(v => v.status === 'Upcoming').sort((p, q) => p.start.localeCompare(q.start))[0] : undefined
  return next ? <AddToCalendar key={next.id} visit={next} recordId={recordId} label={t.cta.nextToCalendar(a.relation === 'self' ? undefined : records[recordId].patient.preferred)} /> : null
}
