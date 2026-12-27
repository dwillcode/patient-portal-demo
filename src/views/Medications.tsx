import type { Medication } from '../data/patient'
import { usePortal } from '../store'
import { useT } from '../i18n'
import { Badge, Card, PageHead } from '../components/ui'
import { fmtDate } from '../lib'

export function Medications() {
  const { refills, setRefills, log, toast, data, who } = usePortal()
  const { t, td } = useT()
  const x = t.meds
  const medications = data.medications
  const request = (m: Medication) => {
    setRefills(r => ({ ...r, [m.id]: new Date().toISOString() }))
    log('REFILL_REQUESTED', `medication/${m.id}`)
    toast(m.refillsLeft > 0 ? x.refillSent(td(m.name)) : x.renewAsked(m.prescriber, td(m.name)))
  }
  return (
    <>
      <PageHead title={x.title} lead={x.lead(who)} />
      {medications.length === 0 && <Card><p className="empty">{x.none}</p></Card>}
      <div className="meds">
        {medications.map(m => (
          <Card key={m.id} className="med">
            <div className="med-top">
              <div><h2>{td(m.name)}</h2><span className="muted">{td(m.dose)} · {x.forCondition(td(m.forCondition))}</span></div>
              {m.refillsLeft > 0 ? <Badge tone="good">{x.refillsLeft(m.refillsLeft)}</Badge> : <Badge tone="warn">{x.needsRenewal}</Badge>}
            </div>
            <p className="directions">{td(m.directions)}</p>
            <p className="muted small">{x.by(m.prescriber, fmtDate(m.lastFilled))}</p>
            {refills[m.id] ? (
              <p className="done" role="status">{x.requested}</p>
            ) : (
              <button className="btn primary sm" onClick={() => request(m)}>{m.refillsLeft > 0 ? x.refill : x.renew}</button>
            )}
          </Card>
        ))}
      </div>
    </>
  )
}
