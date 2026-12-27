import { Badge, Card, Masked, PageHead } from '../components/ui'
import { fmtDate, money } from '../lib'
import { usePortal } from '../store'

export function Billing() {
  const { data, access, persona, whose } = usePortal()
  const { patient, statements } = data
  const dueOn = statements.find(s => s.status === 'Due')
  const due = statements.filter(s => s.status === 'Due').reduce((n, s) => n + s.youOwe, 0)
  return (
    <>
      <PageHead title="Billing" lead={`${whose} statements from Oakridge Family Medicine, after insurance has paid its share.`} />
      {access.relation === 'parent' && <p className="note">Bills for {patient.preferred} go to {persona.user.name} as the parent or guardian.</p>}
      {access.relation === 'caregiver' && <p className="note">Bills go to {patient.name}. Your caregiver access lets you view them and ask the billing office questions on {patient.preferred}'s behalf.</p>}
      <div className="grid2">
        <Card className="balance">
          <span className="tile-k">{access.relation === 'caregiver' ? `${patient.preferred} owes` : 'You owe'}</span>
          <strong className="big">{money(due)}</strong>
          <p className="muted">{dueOn ? `Due January 15, 2027 for the visit on ${fmtDate(dueOn.date)}.` : 'Nothing is due.'}</p>
          <button className="btn primary" disabled aria-describedby="pay-off">Pay online</button>
          <p id="pay-off" className="muted small">Payments are turned off in this demo. A live portal would hand off to a PCI-compliant processor so card numbers never touch the portal.</p>
        </Card>
        <Card title="Insurance on file">
          <dl className="facts">
            <div><dt>Plan</dt><dd>{patient.plan}</dd></div>
            <div><dt>Member ID</dt><dd><Masked label="member ID" value={patient.memberId} /></dd></div>
          </dl>
        </Card>
      </div>
      <Card title="Statements">
        <table className="stack">
          <thead><tr><th>Visit</th><th>Charged</th><th>Insurance paid</th><th>Adjustments</th><th>Your part</th></tr></thead>
          <tbody>
            {statements.map(s => (
              <tr key={s.id}>
                <td><strong>{s.service}</strong><br /><span className="muted">{fmtDate(s.date)}</span></td>
                <td>{money(s.charged)}</td>
                <td>{money(s.insurancePaid)}</td>
                <td>{money(s.adjustments)}</td>
                <td><strong>{money(s.youOwe)}</strong> <Badge tone={s.status === 'Due' ? 'warn' : 'good'}>{s.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  )
}
