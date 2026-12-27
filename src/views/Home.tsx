import { providers } from '../data/patient'
import { followUpFor, isOpen } from '../fhir/followup'
import { trendFor } from '../fhir/results'
import { usePortal } from '../store'
import { useT } from '../i18n'
import { Badge, Card, ClinicContact } from '../components/ui'
import { fmtDate, fmtDay, fmtTime, money } from '../lib'
import { A1C_LOINC, Trend } from './Results'
import { FamilySnapshot, FamilyToggle, useFamilyMode } from '../components/FamilySnapshot'

export function Home() {
  const { appointments, threads, data, results, persona, self, who, canSee } = usePortal()
  const { t, td } = useT()
  const h = t.home
  const next = appointments.filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))[0]
  const unread = threads.filter(x => x.unread)
  const due = data.statements.filter(s => s.status === 'Due').reduce((n, s) => n + s.youOwe, 0)
  const newest = results.reports[0]
  const openFollowUps = results.reports.flatMap(r => r.results).filter(r => isOpen(followUpFor(r.id, r.flag, appointments))).length
  const trend = trendFor(results.observations, A1C_LOINC)
  const doc = (id: string) => providers.find(p => p.id === id)?.name ?? ''
  const hl = data.highlight
  const newCount = newest ? results.reports.filter(r => r.date === newest.date).length : 0
  const [mode, setMode] = useFamilyMode()
  const family = self && persona.access.length > 1

  return (
    <>
      <header className="hero">
        <div>
          <p className="hello">{h.hello(persona.user.name.split(' ')[0], self ? undefined : data.patient.name)}</p>
          <h1 tabIndex={-1} id="page-title">{td(hl.title)}</h1>
          <p className="lead">{td(hl.lead)}</p>
          <div className="row">
            <a className="btn primary" href={hl.href}>{td(hl.cta)}</a>
            {canSee('results') && hl.href !== '#results' && <a className="btn ghost light" href="#results">{h.seeAllResults}</a>}
          </div>
        </div>
        {trend.length > 1 ? (
          <div className="hero-chart"><Trend points={trend} goal={7} label={h.a1c} /></div>
        ) : (
          <div className="hero-next">
            <p className="tile-k">{h.nextVisit}</p>
            {next ? <><strong>{fmtDay(next.start)}</strong><span>{fmtTime(next.start)} · {td(next.type)}</span><span>{doc(next.providerId)}</span></> : <strong>{h.nothingBooked}</strong>}
          </div>
        )}
      </header>

      {family && <FamilyToggle mode={mode} onChange={setMode} />}
      {family && mode === 'all' ? <FamilySnapshot /> : <>
      <div className="grid4">
        <a className="tile" href="#appointments">
          <span className="tile-k">{h.nextVisit}</span>
          {next ? <><strong>{fmtDay(next.start)}</strong><span>{fmtTime(next.start)} · {h.withDoc(td(next.type), doc(next.providerId))}</span></> : <strong>{h.nothingBooked}</strong>}
        </a>
        {canSee('messages') && (
          <a className="tile" href="#messages">
            <span className="tile-k">{h.messages}</span>
            <strong>{unread.length ? h.unread(unread.length) : h.allRead}</strong>
            <span>{unread[0]?.subject ?? h.replyTime}</span>
          </a>
        )}
        {canSee('results') && (
          <a className="tile" href="#results">
            <span className="tile-k">{h.results}</span>
            {newest ? (
              <><strong>{h.newReports(newCount)}</strong><span>{h.released(fmtDate(newest.date), openFollowUps)}</span></>
            ) : <><strong>{h.noneYet}</strong><span>{h.showHere}</span></>}
          </a>
        )}
        <a className="tile" href="#billing">
          <span className="tile-k">{h.balance}</span>
          <strong>{money(due)}</strong>
          <span>{due ? h.visitOn(who, fmtDate(data.statements.find(s => s.status === 'Due')!.date)) : h.nothingDue}</span>
        </a>
      </div>

      <div className="grid2">
        <Card title={h.careReminders}>
          {data.summary.careGaps.length ? (
            <ul className="list">
              {data.summary.careGaps.map(g => (
                <li key={g.label}><span>{td(g.label)}</span><Badge tone={g.due.startsWith('Overdue') ? 'warn' : 'info'}>{td(g.due)}</Badge></li>
              ))}
            </ul>
          ) : <p className="muted">{h.nothingDueNow}</p>}
        </Card>
        {next?.note ? (
          <Card title={h.beforeNext}>
            <p>{td(next.note)}</p>
            <p className="muted">{td(next.location)}</p>
          </Card>
        ) : <Card><ClinicContact /></Card>}
      </div>
      {next?.note && <Card><ClinicContact /></Card>}
      </>}
    </>
  )
}
