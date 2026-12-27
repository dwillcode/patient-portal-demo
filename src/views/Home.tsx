import { providers } from '../data/patient'
import { followUpFor, isOpen } from '../fhir/followup'
import { trendFor } from '../fhir/results'
import { usePortal } from '../store'
import { Badge, Card } from '../components/ui'
import { fmtDate, fmtDay, fmtTime, money } from '../lib'
import { A1C_LOINC, Trend } from './Results'

export function Home() {
  const { appointments, threads, data, results, persona, self, whose, canSee } = usePortal()
  const next = appointments.filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))[0]
  const unread = threads.filter(t => t.unread)
  const due = data.statements.filter(s => s.status === 'Due').reduce((n, s) => n + s.youOwe, 0)
  const newest = results.reports[0]
  const openFollowUps = results.reports.flatMap(r => r.results).filter(r => isOpen(followUpFor(r.id, r.flag, appointments))).length
  const trend = trendFor(results.observations, A1C_LOINC)
  const doc = (id: string) => providers.find(p => p.id === id)?.name ?? ''
  const h = data.highlight

  return (
    <>
      <header className="hero">
        <div>
          <p className="hello">Hello, {persona.user.name.split(' ')[0]}{self ? '' : ` · ${data.patient.name}'s record`}</p>
          <h1 tabIndex={-1} id="page-title">{h.title}</h1>
          <p className="lead">{h.lead}</p>
          <div className="row">
            <a className="btn primary" href={h.href}>{h.cta}</a>
            {canSee('results') && h.href !== '#results' && <a className="btn ghost light" href="#results">See all results</a>}
          </div>
        </div>
        {trend.length > 1 ? (
          <div className="hero-chart"><Trend points={trend} goal={7} label="Hemoglobin A1c, %" /></div>
        ) : (
          <div className="hero-next">
            <p className="tile-k">Next visit</p>
            {next ? <><strong>{fmtDay(next.start)}</strong><span>{fmtTime(next.start)} · {next.type}</span><span>{doc(next.providerId)}</span></> : <strong>Nothing booked</strong>}
          </div>
        )}
      </header>

      <div className="grid4">
        <a className="tile" href="#appointments">
          <span className="tile-k">Next visit</span>
          {next ? <><strong>{fmtDay(next.start)}</strong><span>{fmtTime(next.start)} · {next.type} with {doc(next.providerId)}</span></> : <strong>Nothing booked</strong>}
        </a>
        {canSee('messages') && (
          <a className="tile" href="#messages">
            <span className="tile-k">Messages</span>
            <strong>{unread.length ? `${unread.length} unread` : 'All read'}</strong>
            <span>{unread[0]?.subject ?? 'The care team usually replies within 1 business day'}</span>
          </a>
        )}
        {canSee('results') && (
          <a className="tile" href="#results">
            <span className="tile-k">Results</span>
            {newest ? (
              <><strong>{results.reports.filter(r => r.date === newest.date).length} new {results.reports.filter(r => r.date === newest.date).length === 1 ? 'report' : 'reports'}</strong>
                <span>Released {fmtDate(newest.date)}{openFollowUps ? ` · ${openFollowUps} follow-up${openFollowUps > 1 ? 's' : ''} open` : ''}</span></>
            ) : <><strong>None yet</strong><span>Results show here once released</span></>}
          </a>
        )}
        <a className="tile" href="#billing">
          <span className="tile-k">Balance</span>
          <strong>{money(due)}</strong>
          <span>{due ? `${whose} visit on ${fmtDate(data.statements.find(s => s.status === 'Due')!.date)}` : 'Nothing due'}</span>
        </a>
      </div>

      <div className="grid2">
        <Card title="Care reminders">
          {data.summary.careGaps.length ? (
            <ul className="list">
              {data.summary.careGaps.map(g => (
                <li key={g.label}><span>{g.label}</span><Badge tone={g.due.startsWith('Overdue') ? 'warn' : 'info'}>{g.due}</Badge></li>
              ))}
            </ul>
          ) : <p className="muted">Nothing due right now.</p>}
        </Card>
        {next?.note && (
          <Card title="Before the next visit">
            <p>{next.note}</p>
            <p className="muted">{next.location}</p>
          </Card>
        )}
      </div>
    </>
  )
}
