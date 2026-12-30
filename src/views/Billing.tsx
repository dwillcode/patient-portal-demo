import { coParents } from '../kept'
import { ReachPractice } from '../components/Reach'
import { Terms } from '../components/Terms'
import { Badge, Card, Masked, PageHead } from '../components/ui'
import { NameIn, PersonLink } from '../components/PersonLink'
import { fmtDate, money } from '../lib'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { useState } from 'react'
import { personas } from '../data/households'
import { owedBy, planLeft, sum } from '../bills'
import { EstimateCost, PayBill, PayHelp, Receipt } from './PayBill'
import { link, routeItem, useFocusItem } from '../nav'

/** The billing page, #billing/pay, #billing/estimate, #billing/receipt-<payment>, or #billing/<statement> to focus one bill. */
export function Billing() {
  const { payments } = usePortal()
  const { features } = useConfig()
  const [item] = useState(routeItem)
  const receipt = payments.find(p => `receipt-${p.id}` === item)
  if (receipt) return <Receipt payment={receipt} />
  if (item === 'pay' && features.payments) return <PayBill />
  return item === 'estimate' ? <EstimateCost /> : <Bills />
}

function Bills() {
  const { data, access, persona, who, statements, payments, otherPayments } = usePortal()
  const { t, td } = useT()
  const x = t.billing
  const { practice, features } = useConfig()
  const { patient } = data
  const nameOf = (id?: string) => personas.find(p => p.user.id === id)?.user.name ?? ''
  /** For a teen: whoever the bills go to. */
  const payers = access.relation === 'self' ? [...new Set(statements.flatMap(s => nameOf(s.billTo) || []))] : []
  /** Two parents: each bill says whose it is. */
  const split = access.relation === 'parent' && coParents(patient.id, persona.user.id).length > 0
  const plans = payments.filter(p => p.plan)
  const dueOn = owedBy(persona.user.id, statements)[0]
  const due = sum(owedBy(persona.user.id, statements))
  const [linked] = useState(() => { const id = routeItem(); return statements.some(s => s.id === id) ? id : '' })
  useFocusItem(linked, !!linked)
  return (
    <>
      <PageHead title={x.title} lead={<NameIn text={x.lead(who, practice.name)} />} />
      {split ? <p className="note">{x.split}</p> : access.relation === 'parent' && <p className="note">{x.parent(<PersonLink recordId={patient.id}>{patient.preferred}</PersonLink>, <PersonLink recordId={persona.access[0].recordId} />)}</p>}
      {payers.length > 0 && <p className="note">{x.teen(payers.join(', '))}</p>}
      {access.relation === 'caregiver' && <p className="note">{x.caregiver(<PersonLink recordId={patient.id} />, <PersonLink recordId={patient.id}>{patient.preferred}</PersonLink>)}</p>}
      <div className="grid2">
        <Card className={due > 0 ? 'balance due' : 'balance'}>
          <span className="tile-k">{plans.length ? x.dueNow : access.relation === 'caregiver' ? <NameIn text={x.owes(patient.preferred)} /> : x.youOwe}</span>
          <strong className="big">{money(due)}</strong>
          <p className="muted">{dueOn ? x.dueOn(fmtDate(dueOn.date)) : x.nothingDue}</p>
          {plans.map(p => <p key={p.id}>{t.pay.planLine(money(planLeft(p)), fmtDate(p.plan![1].date), money(p.plan![1].amount))}</p>)}
          <div className="row">
            {due > 0 && features.payments && <a className="btn primary" href={link('billing', 'pay')}>{x.pay}</a>}
            <a className="btn ghost" href={link('billing', 'estimate')}>{x.estimate}</a>
          </div>
          {due > 0 && (features.payments ? <p className="muted small">{x.payNote}</p> : <><p>{x.payOff}</p><ReachPractice providerId="billing" /></>)}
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
                <td><strong data-item={s.id} tabIndex={-1}><Terms text={td(s.service)} /></strong><br /><span className="muted">{fmtDate(s.date)}</span>{split && <><br /><span className="small" data-bill-to>{s.billTo === persona.user.id ? x.billToYou : x.billTo(nameOf(s.billTo))}</span></>}</td>
                <td>{money(s.charged)}</td>
                <td>{money(s.insurancePaid)}</td>
                <td>{money(s.adjustments)}</td>
                <td><strong>{money(s.youOwe)}</strong> <Badge tone={s.status === 'Due' ? 'warn' : s.status === 'Plan' ? 'info' : 'good'}>{x.status[s.status]}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {payments.length > 0 && (
        <Card title={x.receipts}>
          <ul className="list">{payments.map(p => (
            <li key={p.id}><span><a href={link('billing', `receipt-${p.id}`)}>{p.plan ? t.pay.planReceipt : t.pay.receipt}<span className="sr">: {money(p.amount)}, {fmtDate(p.date)}</span></a><br /><span className="muted">{fmtDate(p.date)} · {t.pay.simulated}</span></span><strong>{money(p.amount)}</strong></li>
          ))}</ul>
        </Card>
      )}
      {otherPayments.length > 0 && (
        <Card title={x.othersPaid}>
          <ul className="list">{otherPayments.map(p => <li key={p.id}><span>{p.plan ? x.planBy(p.by) : x.paidBy(p.by)}<br /><span className="muted">{fmtDate(p.date)} · {t.pay.simulated}</span></span><strong>{money(p.amount)}</strong></li>)}</ul>
        </Card>
      )}
      <PayHelp />
    </>
  )
}
