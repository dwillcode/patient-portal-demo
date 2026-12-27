import { Badge, Card, Masked, PageHead } from '../components/ui'
import { Avatar } from '../components/Avatar'
import { photos } from '../data/photos'
import { records } from '../data/households'
import { fmtDate } from '../lib'
import { maskEmail } from '../security/mask'
import { usePortal } from '../store'

/** Who can open this record, and on what authority. Shown on every record. */
function AccessCard() {
  const { persona, access, self, data } = usePortal()
  if (self) {
    const others = persona.access.filter(a => a.relation !== 'self')
    return (
      <Card title="Records you can open">
        {others.length ? (
          <ul className="list">
            {others.map(a => (
              <li key={a.recordId}>
                <span><strong>{records[a.recordId].patient.name}</strong><br /><span className="muted small">{a.label} · {a.relation === 'caregiver' ? 'caregiver' : 'parent or guardian'} access until {fmtDate(a.expires!)}</span></span>
                <Badge tone={a.level === 'full' ? 'good' : 'warn'}>{a.level === 'full' ? 'Full access' : 'Limited access'}</Badge>
              </li>
            ))}
          </ul>
        ) : <p className="muted">Only your own record. A family member can give you caregiver access from their own account.</p>}
      </Card>
    )
  }
  return (
    <Card title="Your access to this record" aside={<Badge tone={access.level === 'full' ? 'good' : 'warn'}>{access.level === 'full' ? 'Full access' : 'Limited access'}</Badge>}>
      <dl className="facts">
        <div><dt>Record of</dt><dd>{data.patient.name} ({access.label.toLowerCase()})</dd></div>
        <div><dt>Type</dt><dd>{access.relation === 'caregiver' ? 'Caregiver (proxy) access' : 'Parent or guardian access'}</dd></div>
        {access.grantedBy && <div><dt>Granted by</dt><dd>{access.grantedBy}{access.grantedOn ? `, ${fmtDate(access.grantedOn)}` : ''}</dd></div>}
        {access.expires && <div><dt>Ends</dt><dd>{fmtDate(access.expires)}{access.relation === 'caregiver' ? ', unless renewed' : ''}</dd></div>}
      </dl>
      {access.limitNote && <p className="small">{access.limitNote}</p>}
      <p className="muted small">Every page you open on this record is written to the access log under your own name.</p>
    </Card>
  )
}

export function Record() {
  const { data, self, access } = usePortal()
  const { patient, summary } = data
  const limited = access.level === 'limited'
  return (
    <>
      <PageHead
        title="Health summary"
        lead={`A snapshot of what's in ${self ? 'your' : `${patient.preferred}'s`} record. Identifiers stay hidden until you choose to show them.`}
      />
      <div className="grid2">
        <Card title={self ? 'About you' : `About ${patient.preferred}`}>
          <figure className="id-photo">
            <Avatar recordId={patient.id} size={96} />
            <figcaption className="small muted">Photo taken at the new-patient visit on {fmtDate(photos[patient.id]?.takenOn ?? patient.dob)}. It helps staff and family confirm they have the right person. In this demo it's an AI-generated picture of someone who doesn't exist.</figcaption>
          </figure>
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
        <AccessCard />
      </div>
      {!limited && (
        <div className="grid2">
          <Card title="Allergies">
            {summary.allergies.length ? (
              <ul className="list">
                {summary.allergies.map(a => (
                  <li key={a.name}><span><strong>{a.name}</strong><br /><span className="muted">{a.reaction}</span></span><Badge tone="bad">{a.severity}</Badge></li>
                ))}
              </ul>
            ) : <p className="muted">No known allergies.</p>}
          </Card>
          <Card title="Conditions">
            {summary.conditions.length ? <ul className="plain">{summary.conditions.map(c => <li key={c}>{c}</li>)}</ul> : <p className="muted">None on file.</p>}
          </Card>
        </div>
      )}
      {!limited && summary.vitals.length > 0 && (
        <Card title="Latest vitals" aside={<span className="muted small">From the visit on {fmtDate(summary.vitals[0].date)}</span>}>
          <div className="vitals">
            {summary.vitals.map(v => <div key={v.label}><span className="tile-k">{v.label}</span><strong>{v.value}</strong> <span className="muted">{v.unit}</span></div>)}
          </div>
        </Card>
      )}
      <div className="grid2">
        <Card title="Immunizations">
          <ul className="list">{summary.immunizations.map(i => <li key={i.name}><span>{i.name}</span><span className="muted">{fmtDate(i.date)}</span></li>)}</ul>
        </Card>
        {!limited && (
          <Card title="Care reminders">
            {summary.careGaps.length
              ? <ul className="list">{summary.careGaps.map(g => <li key={g.label}><span>{g.label}</span><Badge tone={g.due.startsWith('Overdue') ? 'warn' : 'info'}>{g.due}</Badge></li>)}</ul>
              : <p className="muted">Nothing due right now.</p>}
          </Card>
        )}
      </div>
    </>
  )
}
