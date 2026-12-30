import { LargePrint } from '../components/LargePrint'
import { ReachPractice } from '../components/Reach'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { link } from '../nav'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { Card, PageHead } from '../components/ui'
import { NameIn, PersonLink } from '../components/PersonLink'
import { Reveal } from '../components/Reveal'
import { Terms } from '../components/Terms'
import { DEMO_NOW, fmtDate, money } from '../lib'
import { canPlan, owedBy, estimatesFor, planLeft, planMonths, schedule, sum, type Installment, type Payment } from '../bills'
import type { Statement } from '../data/patient'

const today = () => schedule(0, 1, DEMO_NOW)[0].date

function BillList({ bills }: { bills: Statement[] }) {
  const { td } = useT()
  return <ul className="list">{bills.map(s => <li key={s.id}><span><strong><Terms text={td(s.service)} /></strong><br /><span className="muted">{fmtDate(s.date)}</span></span><strong>{money(s.youOwe)}</strong></li>)}</ul>
}
function Plan({ list }: { list: Installment[] }) {
  const { t } = useT()
  return <ol className="plain-list tight">{list.map((p, i) => <li key={p.date}>{i === 0 ? t.pay.todayPay(money(p.amount)) : t.pay.laterPay(fmtDate(p.date), money(p.amount))}</li>)}</ol>
}

/** Help for someone who can't pay: a message where the account can send one, otherwise a call or a text. */
export function PayHelp() {
  const { canSee } = usePortal()
  const { t } = useT()
  return canSee('messages') ? <p>{t.pay.trouble} <a href={link('messages', 'new-billing')}>{t.pay.askBilling}</a></p> : <><p>{t.pay.trouble}</p><ReachPractice providerId="billing" /></>
}

/** #billing/pay: choose, check, then a simulated payment. Nothing is charged until the check step, so a slip can be fixed. */
export function PayBill() {
  const { statements, access, persona, data, log, setPayments } = usePortal()
  const { t } = useT()
  const x = t.pay
  const bills = owedBy(persona.user.id, statements), total = sum(bills)
  const options = canPlan(access) ? planMonths(total) : []
  const [way, setWay] = useState<'full' | 'plan'>('full')
  const [months, setMonths] = useState(options[0] ?? 2)
  const [checking, setChecking] = useState(false)
  const head = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  useEffect(() => { if (moved.current) head.current?.focus() }, [checking])
  const step = (on: boolean) => { moved.current = true; setChecking(on) }

  const plan = way === 'plan' ? schedule(total, months) : undefined
  const now = plan ? plan[0].amount : total

  const pay = () => {
    const p: Payment = { id: `P${Date.now().toString(36).toUpperCase()}`, date: today(), amount: now, bills: bills.map(b => b.id), by: persona.user.name, plan }
    setPayments(list => [p, ...list])
    log(plan ? 'PAYMENT_PLAN_STARTED' : 'PAYMENT_MADE', `billing/${p.bills.join('+')}`)
    location.hash = link('billing', `receipt-${p.id}`).slice(1)
  }

  return (
    <div className="summary">
      <a className="back" href={link('billing')}>{x.back}</a>
      <PageHead stop="billing" title={x.title} lead={<NameIn text={x.lead(data.patient.name)} />} />
      <p className="note"><strong>{x.simulated}</strong> {x.simulatedNote}</p>
      {!bills.length ? <Card><p>{t.billing.nothingDue}</p></Card> : (
        <form className="card form pay" onSubmit={(e: FormEvent) => { e.preventDefault(); if (checking) pay(); else step(true) }}>
          <h2 ref={head} tabIndex={-1}>{checking ? x.checkH : x.chooseH}</h2>
          <BillList bills={bills} />
          {!checking ? (
            <>
              {options.length > 0 ? (
                <fieldset>
                  <legend>{x.how}</legend>
                  <div className="seg">
                    <label className="seg-opt"><input type="radio" name="way" value="full" checked={way === 'full'} onChange={() => setWay('full')} /><span>{x.full(money(total))}</span></label>
                    <label className="seg-opt"><input type="radio" name="way" value="plan" checked={way === 'plan'} onChange={() => setWay('plan')} /><span>{x.plan}</span></label>
                  </div>
                </fieldset>
              ) : <p className="muted small"><NameIn text={canPlan(access) ? x.tooSmall : x.noPlan(data.patient.preferred)} /></p>}
              <Reveal>{plan && (
                <div>
                  <fieldset>
                    <legend>{x.months}</legend>
                    <div className="seg">{options.map(m => <label key={m} className="seg-opt"><input type="radio" name="months" value={m} checked={months === m} onChange={() => setMonths(m)} /><span>{x.monthsOpt(m)}</span></label>)}</div>
                  </fieldset>
                  <div aria-live="polite"><h3>{x.preview}</h3><Plan list={plan} /><p className="muted small">{x.noFees(money(total))}</p></div>
                </div>
              )}</Reveal>
              <CardOnFile />
              <button className="btn primary">{x.review}</button>
            </>
          ) : (
            <>
              <dl className="facts">
                <div><dt>{x.payNow}</dt><dd>{money(now)}</dd></div>
                {plan && <div><dt>{x.payLater}</dt><dd>{money(planLeft({ id: '', date: '', amount: 0, bills: [], by: '', plan }))}</dd></div>}
                <div><dt>{x.payer}</dt><dd><PersonLink recordId={persona.access[0].recordId} /></dd></div>
              </dl>
              {plan && <div><h3>{x.preview}</h3><Plan list={plan} /></div>}
              <CardOnFile />
              <div className="row">
                <button className="btn primary">{plan ? x.start(money(now)) : x.payBtn(money(now))}</button>
                <button type="button" className="btn ghost" onClick={() => step(false)}>{x.change}</button>
              </div>
            </>
          )}
        </form>
      )}
      <PayHelp />
    </div>
  )
}

/** The made-up saved card. There's no way to add or type one, so nobody enters a real number. */
function CardOnFile() {
  const { persona } = usePortal()
  const { t } = useT()
  return <p className="on-file"><strong>{t.pay.card}</strong> {t.pay.cardIs} <span className="muted">(<PersonLink recordId={persona.access[0].recordId} />)</span><br /><span className="muted small">{t.pay.cardNote}</span></p>
}

/** #billing/receipt-<payment>. */
export function Receipt({ payment: p }: { payment: Payment }) {
  const { persona, data } = usePortal()
  const { t } = useT()
  const { practice } = useConfig()
  const x = t.pay
  const bills = data.statements.filter(s => p.bills.includes(s.id))
  return (
    <div className="summary">
      <a className="back no-print" href={link('billing')}>{x.back}</a>
      <p className="print-only">{practice.name} · {practice.phone}</p>
      <PageHead title={p.plan ? x.planReceipt : x.receipt} lead={<NameIn text={p.plan ? x.planDone(money(p.amount)) : x.done(money(p.amount))} />} />
      <p className="note"><strong>{x.simulated}</strong> {x.receiptNote}</p>
      <Card title={x.details}>
        <dl className="facts">
          <div><dt>{x.number}</dt><dd className="mono">{p.id}</dd></div>
          <div><dt>{x.date}</dt><dd>{fmtDate(p.date)}</dd></div>
          <div><dt>{x.for}</dt><dd><PersonLink recordId={data.patient.id} /></dd></div>
          <div><dt>{x.payer}</dt><dd><PersonLink recordId={persona.access[0].recordId} />, {x.cardIs}</dd></div>
          <div><dt>{x.amount}</dt><dd>{money(p.amount)}</dd></div>
        </dl>
      </Card>
      <Card title={x.paidFor}><BillList bills={bills} /></Card>
      {p.plan && <Card title={x.preview}><Plan list={p.plan} /><p className="muted small">{x.noFees(money(sum(bills)))}</p></Card>}
      <div className="no-print"><button className="btn ghost" onClick={() => window.print()}>{x.print}</button><LargePrint /></div>
    </div>
  )
}

/** #billing/estimate: what a common visit might cost. Never presented as a bill. */
export function EstimateCost() {
  const { data } = usePortal()
  const { t, td } = useT()
  const x = t.estimate
  const list = estimatesFor(data.patient.pcpId)
  const [id, setId] = useState('')
  const e = list.find(i => i.id === id)
  return (
    <div className="summary">
      <a className="back" href={link('billing')}>{t.pay.back}</a>
      <PageHead title={x.title} lead={<NameIn text={x.lead(data.patient.name)} />} />
      <p className="note"><strong>{x.notBill}</strong> {x.simulated}</p>
      <div className="card form">
        <label>{x.which}
          <select name="estimate" value={id} onChange={ev => setId(ev.target.value)}>
            <option value="">{x.pick}</option>
            {list.map(i => <option key={i.id} value={i.id}>{td(i.type)}</option>)}
          </select>
        </label>
        <div aria-live="polite"><Reveal>{e && (
          <div className="estimate">
            <p><span className="tile-k">{x.yourPart}</span><br /><strong className="big">{e.high === 0 ? money(0) : x.range(money(e.low), money(e.high))}</strong></p>
            <dl className="facts">
              <div><dt>{x.charge}</dt><dd>{money(e.charge)}</dd></div>
              <div><dt>{x.insurance}</dt><dd>{e.high === 0 ? money(e.charge) : x.range(money(e.charge - e.high), money(e.charge - e.low))}</dd></div>
            </dl>
            <p><Terms text={x.why[e.why]} /></p>
          </div>
        )}</Reveal></div>
      </div>
      <Card title={x.changeH}><ul className="plain-list tight">{x.change.map(c => <li key={c}><Terms text={c} /></li>)}</ul></Card>
      <PayHelp />
    </div>
  )
}
