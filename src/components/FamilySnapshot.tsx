import { dueBills, settle, sum } from '../bills'
import { useEffect, useState } from 'react'
import { canOpen, records } from '../data/households'
import { followUpFor, isOpen } from '../fhir/followup'
import { audit } from '../security/audit'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { fmtDate, fmtDay, money } from '../lib'
import { Avatar } from './Avatar'
import { Badge } from './ui'
import { NameIn, PersonLink } from './PersonLink'
import { FamilyRow } from './Tile'
import { link } from '../nav'

export type FamilyMode = 'me' | 'all'
const KEY = 'ppd.family'

/** Remembers "Just me" or "Everyone in my care" for this browser session. */
export function useFamilyMode(): [FamilyMode, (m: FamilyMode) => void] {
  const [mode, set] = useState<FamilyMode>(() => { try { return sessionStorage.getItem(KEY) === 'me' ? 'me' : 'all' } catch { return 'all' } })
  return [mode, (m: FamilyMode) => { try { sessionStorage.setItem(KEY, m) } catch { /* storage blocked */ } set(m) }]
}

export function FamilyToggle({ mode, onChange }: { mode: FamilyMode; onChange: (m: FamilyMode) => void }) {
  const { t } = useT()
  return (
    <fieldset className="family-toggle">
      <legend className="sr">{t.family.show}</legend>
      <div className="seg">
        {(['me', 'all'] as const).map(m => (
          <label key={m} className="seg-opt"><input type="radio" name="family-mode" value={m} checked={mode === m} onChange={() => onChange(m)} /><span>{m === 'me' ? t.family.justMe : t.family.everyone}</span></label>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * One card per record the account holder can open, built only from the
 * sections their access allows. A limited (teen) record says that some items
 * are private and shows nothing from them. Showing the snapshot is logged for
 * every record on it.
 */
export function FamilySnapshot() {
  const { persona, allAppointments, allPayments, allThreads, chooseRecord, resultsOf } = usePortal()
  const { t, td } = useT()
  const f = t.family
  const c = t.cta
  const { features } = useConfig()

  useEffect(() => {
    for (const a of persona.access) audit.record(persona.user.id, 'FAMILY_VIEW', `Patient/${a.recordId}/snapshot`)
  }, [persona])

  return (
    <section className="family" aria-labelledby="family-title">
      <div className="card-head"><h2 id="family-title">{f.title}</h2></div>
      <p className="muted">{f.lead}</p>
      <ul className="family-grid">
        {persona.access.map(a => {
          const d = records[a.recordId]
          const pt = d.patient
          const see = (s: Parameters<typeof canOpen>[1]) => canOpen(a, s)
          const appts = allAppointments[a.recordId] ?? []
          const next = appts.filter(x => x.status === 'Upcoming').sort((x, y) => x.start.localeCompare(y.start))[0]
          const unreadList = (allThreads[a.recordId] ?? []).filter(x => x.unread)
          const unread = unreadList.length
          const res = resultsOf(a.recordId)
          const newest = res.reports[0]
          const newCount = newest ? res.reports.filter(r => r.date === newest.date).length : 0
          const openFu = res.reports.flatMap(r => r.results).filter(r => isOpen(followUpFor(r.id, r.flag, appts))).length
          const renewList = d.medications.filter(m => m.refillsLeft === 0)
          const renewals = renewList.length
          const bills = dueBills(settle(d.statements, allPayments[a.recordId]))
          const due = sum(bills)
          const rec = a.recordId
          const closed = a.level === 'limited' ? f.privateShort : t.choices.notSharedShort
          const go = (route: string, item?: string) => link(route, item, rec)
          const self = a.relation === 'self'
          return (
            <li key={a.recordId} className="family-card" data-record={a.recordId}>
              <div className="family-who">
                <Avatar recordId={a.recordId} size={72} decorative />
                <div>
                  <h3><PersonLink recordId={a.recordId} /></h3>
                  <p className="muted small">{t.dob(fmtDate(pt.dob))} · {self ? f.you : td(a.label)}</p>
                  {a.level === 'limited' && <Badge tone="warn">{t.record.limited}</Badge>}
                </div>
              </div>
              <ul className="family-facts">
                <FamilyRow person={pt.name} label={f.nextVisit} value={!see('appointments') ? closed : next ? `${fmtDay(next.start)} · ${td(next.type)}` : f.noVisit}
                  href={see('appointments') ? (next ? go('appointments', next.id) : go('appointments', features.booking ? 'new' : undefined)) : undefined}
                  cta={next ? c.viewVisit : features.booking ? c.bookVisit : c.viewVisits} />
                <FamilyRow person={pt.name} label={f.messages} value={see('messages') ? f.unread(unread) : closed}
                  href={see('messages') ? (unread === 1 ? go('messages', unreadList[0].id) : unread ? go('messages') : go('messages', 'new')) : undefined}
                  cta={unread === 1 ? c.readMessage : unread ? c.viewMessages : c.sendMessage} />
                <FamilyRow person={pt.name} label={f.results} value={see('results') ? f.resultsLine(newCount, openFu) : closed}
                  href={see('results') ? (newest && newCount === 1 ? go('results', newest.id) : go('results')) : undefined}
                  cta={newest && newCount === 1 ? c.viewResult : c.viewResults} />
                <FamilyRow person={pt.name} label={f.meds} value={see('medications') ? f.renewals(renewals) : closed}
                  href={see('medications') ? (renewals === 1 ? go('medications', renewList[0].id) : go('medications')) : undefined}
                  cta={renewals === 1 ? c.requestRenewal : c.viewMeds} />
                {features.billing && <FamilyRow person={pt.name} label={f.balance} value={see('billing') ? money(due) : closed}
                  href={see('billing') ? (bills.length === 1 ? go('billing', bills[0].id) : go('billing')) : undefined}
                  cta={bills.length === 1 ? c.viewBill : c.viewBilling} />}
                {a.level === 'full' && <FamilyRow person={pt.name} label={f.reminders} value={see('record') ? f.remindersLine(d.summary.careGaps.length) : closed}
                  href={see('record') ? go('record') : undefined} cta={c.viewReminders} />}
              </ul>
              {a.level === 'limited' && <p className="small"><NameIn text={f.private(pt.preferred)} recordId={a.recordId} /></p>}
              {!self && <button className="btn ghost sm" onClick={() => chooseRecord(a.recordId)}>{f.open(pt.preferred)}</button>}
            </li>
          )
        })}
      </ul>
      <p className="muted small">{f.logged}</p>
    </section>
  )
}
