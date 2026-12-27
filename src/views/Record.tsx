import { patient, record } from '../data/patient'
import { Badge, Card, Masked, PageHead } from '../components/ui'
import { fmtDate } from '../lib'
import { maskEmail } from '../security/mask'

export function Record() {
  return (
    <>
      <PageHead title="Health summary" lead="A snapshot of what's in your record. Identifiers stay hidden until you choose to show them." />
      <div className="grid2">
        <Card title="About you">
          <dl className="facts">
            <div><dt>Name</dt><dd>{patient.name}</dd></div>
            <div><dt>Date of birth</dt><dd><Masked label="date of birth" value={fmtDate(patient.dob)} /></dd></div>
            <div><dt>Medical record number</dt><dd><Masked label="medical record number" value={patient.mrn} /></dd></div>
            <div><dt>Phone</dt><dd><Masked label="phone number" value={patient.phone} /></dd></div>
            <div><dt>Email</dt><dd className="mono">{maskEmail(patient.email)}</dd></div>
            <div><dt>Address</dt><dd><Masked label="home address" value={patient.address} visible={5} /></dd></div>
            <div><dt>Primary care</dt><dd>{patient.pcp}</dd></div>
          </dl>
        </Card>
        <Card title="Allergies">
          <ul className="list">
            {record.allergies.map(a => (
              <li key={a.name}><span><strong>{a.name}</strong><br /><span className="muted">{a.reaction}</span></span><Badge tone="bad">{a.severity}</Badge></li>
            ))}
          </ul>
          <h3>Conditions</h3>
          <ul className="plain">{record.conditions.map(c => <li key={c}>{c}</li>)}</ul>
        </Card>
      </div>
      <Card title="Latest vitals" aside={<span className="muted small">From your visit on {fmtDate(record.vitals[0].date)}</span>}>
        <div className="vitals">
          {record.vitals.map(v => <div key={v.label}><span className="tile-k">{v.label}</span><strong>{v.value}</strong> <span className="muted">{v.unit}</span></div>)}
        </div>
      </Card>
      <div className="grid2">
        <Card title="Immunizations">
          <ul className="list">{record.immunizations.map(i => <li key={i.name}><span>{i.name}</span><span className="muted">{fmtDate(i.date)}</span></li>)}</ul>
        </Card>
        <Card title="Care reminders">
          <ul className="list">{record.careGaps.map(g => <li key={g.label}><span>{g.label}</span><Badge tone={g.due.startsWith('Overdue') ? 'warn' : 'info'}>{g.due}</Badge></li>)}</ul>
        </Card>
      </div>
    </>
  )
}
