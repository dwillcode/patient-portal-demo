import { useEffect, useState } from 'react'
import { canOpen, records } from '../data/households'
import { followUpFor, isOpen } from '../fhir/followup'
import { audit } from '../security/audit'
import { resultsFor, usePortal } from '../store'
import { useT } from '../i18n'
import { fmtDate, fmtDay, money } from '../lib'
import { Avatar } from './Avatar'
import { Badge } from './ui'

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
  const { persona, allAppointments, allThreads, switchRecord } = usePortal()
  const { t, td } = useT()
  const f = t.family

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
          const unread = (allThreads[a.recordId] ?? []).filter(x => x.unread).length
          const res = resultsFor(a.recordId)
          const newest = res.reports[0]
          const newCount = newest ? res.reports.filter(r => r.date === newest.date).length : 0
          const openFu = res.reports.flatMap(r => r.results).filter(r => isOpen(followUpFor(r.id, r.flag, appts))).length
          const renewals = d.medications.filter(m => m.refillsLeft === 0).length
          const due = d.statements.filter(s => s.status === 'Due').reduce((n, s) => n + s.youOwe, 0)
          const self = a.relation === 'self'
          return (
            <li key={a.recordId} className="family-card" data-record={a.recordId}>
              <div className="family-who">
                <Avatar recordId={a.recordId} size={72} decorative />
                <div>
                  <h3>{pt.name}</h3>
                  <p className="muted small">{t.dob(fmtDate(pt.dob))} · {self ? f.you : td(a.label)}</p>
                  {a.level === 'limited' && <Badge tone="warn">{t.record.limited}</Badge>}
                </div>
              </div>
              <dl className="family-facts">
                <div><dt>{f.nextVisit}</dt><dd>{next ? `${fmtDay(next.start)} · ${td(next.type)}` : f.noVisit}</dd></div>
                <div><dt>{f.messages}</dt><dd>{see('messages') ? f.unread(unread) : f.privateShort}</dd></div>
                <div><dt>{f.results}</dt><dd>{see('results') ? f.resultsLine(newCount, openFu) : f.privateShort}</dd></div>
                <div><dt>{f.meds}</dt><dd>{see('medications') ? f.renewals(renewals) : f.privateShort}</dd></div>
                <div><dt>{f.balance}</dt><dd>{money(due)}</dd></div>
                {a.level === 'full' && <div><dt>{f.reminders}</dt><dd>{f.remindersLine(d.summary.careGaps.length)}</dd></div>}
              </dl>
              {a.level === 'limited' && <p className="small">{f.private(pt.preferred)}</p>}
              {!self && <button className="btn ghost sm" onClick={() => switchRecord(a.recordId)}>{f.open(pt.preferred)}</button>}
            </li>
          )
        })}
      </ul>
      <p className="muted small">{f.logged}</p>
    </section>
  )
}
