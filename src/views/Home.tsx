import { patient, providers, record, statements } from '../data/patient'
import { A1C_LOINC, labResults, reports } from '../data/results'
import { followUpFor, isOpen } from '../fhir/followup'
import { usePortal } from '../store'
import { Badge, Card } from '../components/ui'
import { fmtDate, fmtDay, fmtTime, money } from '../lib'
import { a1cTrend, Trend } from './Results'

export function Home() {
  const { appointments, threads } = usePortal()
  const next = appointments.filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))[0]
  const unread = threads.filter(t => t.unread)
  const due = statements.filter(s => s.status === 'Due').reduce((n, s) => n + s.youOwe, 0)
  const latestA1c = labResults.filter(r => r.loinc === A1C_LOINC).sort((a, b) => b.date.localeCompare(a.date))[0]
  const newest = reports[0]
  const openFollowUps = reports.flatMap(r => r.results).filter(r => isOpen(followUpFor(r.id, r.flag, appointments))).length
  const doc = (id: string) => providers.find(p => p.id === id)?.name ?? ''

  return (
    <>
      <header className="hero">
        <div>
          <p className="hello">Good morning, {patient.preferred}</p>
          <h1 tabIndex={-1} id="page-title">Your A1c is down to {latestA1c.value}%</h1>
          <p className="lead">That's your lowest result in a year. Dr. Okafor left you a note about it.</p>
          <div className="row">
            <a className="btn primary" href="#messages">Read the note</a>
            <a className="btn ghost light" href="#results">See all results</a>
          </div>
        </div>
        <div className="hero-chart"><Trend points={a1cTrend} goal={7} label="Hemoglobin A1c, %" /></div>
      </header>

      <div className="grid4">
        <a className="tile" href="#appointments">
          <span className="tile-k">Next visit</span>
          {next ? <><strong>{fmtDay(next.start)}</strong><span>{fmtTime(next.start)} · {next.type} with {doc(next.providerId)}</span></> : <strong>Nothing booked</strong>}
        </a>
        <a className="tile" href="#messages">
          <span className="tile-k">Messages</span>
          <strong>{unread.length ? `${unread.length} unread` : 'All read'}</strong>
          <span>{unread[0]?.subject ?? 'Your care team usually replies within 1 business day'}</span>
        </a>
        <a className="tile" href="#results">
          <span className="tile-k">New results</span>
          <strong>{reports.filter(r => r.date === newest.date).length} reports</strong>
          <span>Released {fmtDate(newest.date)}{openFollowUps ? ` · ${openFollowUps} follow-up${openFollowUps > 1 ? 's' : ''} open` : ''}</span>
        </a>
        <a className="tile" href="#billing">
          <span className="tile-k">Balance</span>
          <strong>{money(due)}</strong>
          <span>{due ? 'From your October visit' : 'Nothing due'}</span>
        </a>
      </div>

      <div className="grid2">
        <Card title="Care reminders">
          <ul className="list">
            {record.careGaps.map(g => (
              <li key={g.label}><span>{g.label}</span><Badge tone={g.due.startsWith('Overdue') ? 'warn' : 'info'}>{g.due}</Badge></li>
            ))}
          </ul>
        </Card>
        {next?.note && (
          <Card title="Before your next visit">
            <p>{next.note}</p>
            <p className="muted">{next.location}</p>
          </Card>
        )}
      </div>
    </>
  )
}
