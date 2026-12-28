import { Terms } from '../components/Terms'
import { Badge, Card, Masked, PageHead } from '../components/ui'
import { NameIn, PersonLink } from '../components/PersonLink'
import { fmtDate, money } from '../lib'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { useState } from 'react'
import { routeItem, useFocusItem } from '../nav'

export function Billing() {
  const { data, access, persona, who } = usePortal()
  const { t, td } = useT()
  const x = t.billing
  const { practice } = useConfig()
  const { patient, statements } = data
  const dueOn = statements.find(s => s.status === 'Due')
  const due = statements.filter(s => s.status === 'Due').reduce((n, s) => n + s.youOwe, 0)
  const [linked] = useState(() => { const id = routeItem(); return statements.some(s => s.id === id) ? id : '' })
  useFocusItem(linked, !!linked)
  return (
    <>
      <PageHead title={x.title} lead={<NameIn text={x.lead(who, practice.name)} />} />
      {access.relation === 'parent' && <p className="note">{x.parent(<PersonLink recordId={patient.id}>{patient.preferred}</PersonLink>, <PersonLink recordId={persona.access[0].recordId} />)}</p>}
      {access.relation === 'caregiver' && <p className="note">{x.caregiver(<PersonLink recordId={patient.id} />, <PersonLink recordId={patient.id}>{patient.preferred}</PersonLink>)}</p>}
      <div className="grid2">
        <Card className={due > 0 ? 'balance due' : 'balance'}>
          <span className="tile-k">{access.relation === 'caregiver' ? <NameIn text={x.owes(patient.preferred)} /> : x.youOwe}</span>
          <strong className="big">{money(due)}</strong>
          <p className="muted">{dueOn ? x.dueOn(fmtDate(dueOn.date)) : x.nothingDue}</p>
          <button className="btn primary" disabled aria-describedby="pay-off">{x.pay}</button>
          <p id="pay-off" className="muted small"><Terms text={x.payOff} /></p>
        </Card>
        <Card title={x.insurance}>
          <dl className="facts">
            <div><dt>{x.plan}</dt><dd><Terms text={patient.plan} /></dd></div>
            <div><dt>{x.memberId}</dt><dd><Masked label={x.memberIdLabel} value={patient.memberId} /></dd></div>
          </dl>
        </Card>
      </div>
      <Card title={x.statements}>
        <table className="stack">
          <thead><tr>{x.cols.map(c => <th key={c}><Terms text={c} /></th>)}</tr></thead>
          <tbody>
            {statements.map(s => (
              <tr key={s.id} className={s.id === linked ? 'is-target' : undefined}>
                <td><strong data-item={s.id} tabIndex={-1}><Terms text={td(s.service)} /></strong><br /><span className="muted">{fmtDate(s.date)}</span></td>
                <td>{money(s.charged)}</td>
                <td>{money(s.insurancePaid)}</td>
                <td>{money(s.adjustments)}</td>
                <td><strong>{money(s.youOwe)}</strong> <Badge tone={s.status === 'Due' ? 'warn' : 'good'}>{x.status[s.status]}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  )
}
