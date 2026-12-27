import type { Medication } from '../data/patient'
import { usePortal } from '../store'
import { Badge, Card, PageHead } from '../components/ui'
import { fmtDate } from '../lib'

export function Medications() {
  const { refills, setRefills, log, toast, data, self } = usePortal()
  const medications = data.medications
  const request = (m: Medication) => {
    setRefills(r => ({ ...r, [m.id]: new Date().toISOString() }))
    log('REFILL_REQUESTED', `medication/${m.id}`)
    toast(m.refillsLeft > 0 ? `Refill sent to your pharmacy for ${m.name}.` : `Asked ${m.prescriber} to renew ${m.name}.`)
  }
  return (
    <>
      <PageHead title="Medications" lead={`${self ? 'Your' : `${data.patient.preferred}'s`} current prescriptions. Tell the care team if anything here is wrong.`} />
      {medications.length === 0 && <Card><p className="empty">No current prescriptions on file.</p></Card>}
      <div className="meds">
        {medications.map(m => (
          <Card key={m.id} className="med">
            <div className="med-top">
              <div><h2>{m.name}</h2><span className="muted">{m.dose} · for {m.forCondition.toLowerCase()}</span></div>
              {m.refillsLeft > 0 ? <Badge tone="good">{m.refillsLeft} refills left</Badge> : <Badge tone="warn">Needs renewal</Badge>}
            </div>
            <p className="directions">{m.directions}</p>
            <p className="muted small">Prescribed by {m.prescriber} · last filled {fmtDate(m.lastFilled)}</p>
            {refills[m.id] ? (
              <p className="done" role="status">Request sent. We'll message you when it's ready.</p>
            ) : (
              <button className="btn primary sm" onClick={() => request(m)}>{m.refillsLeft > 0 ? 'Request refill' : 'Ask for renewal'}</button>
            )}
          </Card>
        ))}
      </div>
    </>
  )
}
