import { WithStop } from '../guide/Guide'
import { Terms, TermScope } from '../components/Terms'
import { ProviderName, ProviderPhoto, providerById } from '../components/Provider'
import { followUpFor, isOpen } from '../fhir/followup'
import { trendFor } from '../fhir/results'
import { usePortal } from '../store'
import { owedBy, planLeft, sum } from '../bills'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { Badge, Card, ClinicContact } from '../components/ui'
import { fmtDate, fmtDay, fmtTime, money } from '../lib'
import { A1C_LOINC, Trend } from './Results'
import { FamilySnapshot, FamilyToggle, useFamilyMode } from '../components/FamilySnapshot'
import { Avatar } from '../components/Avatar'
import { NameIn } from '../components/PersonLink'
import { Tile } from '../components/Tile'
import { link } from '../nav'
import { useEffect } from 'react'
import { newReports, NextToCalendar, QuickActions, TodoList, useTodos } from '../components/Todo'
import type { HeroPoint } from '../data/households'
import { pinAddress } from '../nav'

/** A hero line. Words that name a page or an item link straight to it. */
function Point({ point: p }: { point: HeroPoint }) {
  const { recordId } = usePortal()
  const { td } = useT()
  const text = td(p.text), words = p.go ? td(p.go.words) : '', at = words ? text.indexOf(words) : -1
  if (at < 0 || !p.go) return <NameIn text={text} recordId={p.about} />
  return <><NameIn text={text.slice(0, at)} recordId={p.about} /><a className="point-link" href={p.go.href} onClick={() => pinAddress(recordId)}>{words}</a><NameIn text={text.slice(at + words.length)} recordId={p.about} /></>
}

export function Home() {
  const { appointments, threads, data, results, persona, self, who, canSee, recordId, statements, payments, waiting, reportShown, seenReports } = usePortal()
  const { t, td } = useT()
  const h = t.home
  const next = appointments.filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))[0]
  const unread = threads.filter(x => x.unread)
  const due = sum(owedBy(persona.user.id, statements))
  const newest = results.reports[0]
  const openFollowUps = results.reports.flatMap(r => r.results).filter(r => isOpen(followUpFor(r.id, r.flag, appointments))).length
  const trend = trendFor(results.observations, A1C_LOINC)
  const { features } = useConfig()
  // A headline about a visit's date is only true while the visit stays where it was.
  const asBooked = (id?: string) => !id || data.appointments.find(a => a.id === id)?.start === appointments.find(a => a.id === id && a.status === 'Upcoming')?.start
  const seeVisits = canSee('appointments')
  // Without the result it's about, the headline falls back to the next visit, or just the record's name.
  const plain = !!data.highlight.report && !reportShown(recordId, data.highlight.report)
  const base = plain ? {
    title: !seeVisits ? t.choices.heroPlain(who) : next ? t.visit.nextIs(who, fmtDay(next.start)) : t.visit.noneNext(who),
    points: waiting.length && canSee('results') ? [{ text: t.choices.waitingH(waiting.length) }] as typeof data.highlight.points : [],
    ...(waiting.length && canSee('results') ? { href: '#results', cta: 'See results' } : seeVisits ? { href: '#appointments', cta: 'See appointments' } : { href: '#care-team', cta: t.choices.seeTeam }),
  } : { ...data.highlight, points: data.highlight.points.filter(p => asBooked(p.visitId) && (!p.report || reportShown(p.about ?? recordId, p.report))), title: asBooked(data.highlight.visitId) ? data.highlight.title : next ? t.visit.nextIs(who, fmtDay(next.start)) : t.visit.noneNext(who) }
  // With online booking off, the hero can't offer it.
  const hl = features.booking ? base : {
    ...base,
    points: base.points.map(p => (p.noBooking === undefined ? p : { ...p, text: p.noBooking })).filter(p => p.text),
    ...(base.href.startsWith('#appointments/new') ? { href: '#appointments', cta: 'See appointments' } : {}),
  }
  const fresh = newReports(results.reports, seenReports)
  const newCount = fresh.length
  const todo = useTodos()(recordId)
  const pcp = td(providerById(data.patient.pcpId)!.name)
  const [mode, setMode] = useFamilyMode()
  const family = self && persona.access.length > 1
  const c = t.cta
  const bills = owedBy(persona.user.id, statements), planOwed = payments.reduce((n, p) => n + planLeft(p), 0)
  // On an account with more than one person, each tile shows whose record it's about.
  const multi = persona.access.length > 1
  const pic = multi ? { recordId, person: data.patient.name } : {}

  // Pin the family view to the account holder's own record in history, so Back from a
  // linked item on another record returns here, to the same view.
  const showFamily = family && mode === 'all'
  useEffect(() => {
    if (showFamily && !location.hash.includes('for=')) {
      try { history.replaceState(null, '', location.pathname + location.search + link('home', '', recordId)) } catch { /* ignore */ }
    }
  }, [showFamily, recordId])

  return (
    <>
      <TermScope><header className="hero">
        <div>
          <p className="hello"><NameIn text={h.hello(persona.user.name.split(' ')[0], self ? undefined : data.patient.name)} /></p>
          <WithStop id="home"><h1 tabIndex={-1} id="page-title"><NameIn text={td(hl.title)} /></h1></WithStop>
          {hl.points.length > 0 && <ul className="lead hero-points" role="list">
            {hl.points.map(p => {
              const photo = multi && p.about
              return (
                <li key={p.text} className={photo ? 'has-photo' : undefined}>
                  {photo && <Avatar recordId={photo} size={40} decorative />}
                  <span><Point point={p} /></span>
                </li>
              )
            })}
          </ul>}
          <div className="row">
            <a className="btn primary" href={hl.href}>{td(hl.cta)}</a>
            {canSee('results') && !hl.href.startsWith('#results') && <a className="btn ghost light" href="#results">{h.seeAllResults}</a>}
          </div>
        </div>
        {trend.length > 1 && canSee('results') ? (
          <div className="hero-chart"><Trend points={trend} goal={7} label={h.a1c} /><a className="chart-link" href={link('results', 'a1c-table')}>{t.trend.see}</a></div>
        ) : seeVisits && (
          <div className="hero-next">
            <p className="tile-k">{h.nextVisit}</p>
            {next ? <><strong>{fmtDay(next.start)}</strong><span>{fmtTime(next.start)} · <Terms text={td(next.type)} /></span><ProviderName id={next.providerId} /></> : <strong>{h.nothingBooked}</strong>}
          </div>
        )}
      </header></TermScope>

      {family && <WithStop id="family"><FamilyToggle mode={mode} onChange={setMode} /></WithStop>}
      {family && mode === 'all' ? <FamilySnapshot /> : <>
      <Card title={<NameIn text={t.todo.title(who)} />} aside={todo.count > 0 ? <Badge tone="info">{t.todo.count(todo.count)}</Badge> : undefined}>
        <TodoList {...todo} person={multi ? data.patient.name : undefined} />
        <div className="row"><QuickActions recordId={recordId} /><NextToCalendar recordId={recordId} /></div>
      </Card>
      <h2 className="glance-h">{h.glance}</h2>
      <div className="grid4">
        {seeVisits && <Tile {...pic} href={next ? link('appointments', next.id) : link('appointments', features.booking ? 'new' : undefined)} label={h.nextVisit}
          main={next ? fmtDay(next.start) : h.nothingBooked}
          detail={next ? <>{fmtTime(next.start)} · {td(next.type)}<span className="prov"><ProviderPhoto id={next.providerId} size={28} />{td(providerById(next.providerId)!.name)}</span></> : undefined}
          cta={next ? c.viewVisit : features.booking ? c.bookVisit : c.viewVisits} />}
        {canSee('messages') && (
          <Tile {...pic} label={h.messages}
            href={unread.length === 1 ? link('messages', unread[0].id) : unread.length ? link('messages') : link('messages', `new-${data.patient.pcpId}`)}
            main={unread.length ? h.unread(unread.length) : h.allRead}
            detail={unread[0]?.subject ?? h.replyTime}
            cta={unread.length === 1 ? c.readMessage : unread.length ? c.viewMessages : c.messageTo(pcp, self ? undefined : data.patient.preferred)} />
        )}
        {canSee('results') && (
          <Tile {...pic} label={h.results}
            href={newest && newCount === 1 ? link('results', fresh[0].id) : link('results')}
            main={newest ? (newCount ? h.newReports(newCount) : h.noNew) : h.noneYet}
            detail={newest ? h.released(fmtDate(newest.date), openFollowUps) : h.showHere}
            cta={newest && newCount === 1 ? c.viewResult : c.viewResults} />
        )}
        {canSee('billing') && <Tile {...pic} label={h.balance}
          href={bills.length === 1 ? link('billing', bills[0].id) : link('billing')}
          main={money(due)}
          detail={due ? h.visitOn(who, fmtDate(bills[0].date)) : planOwed ? t.pay.left(money(planOwed)) : h.nothingDue}
          cta={bills.length === 1 ? c.viewBill : c.viewBilling} />}
      </div>

      <div className="grid2">
        {next?.note && seeVisits && (
          <Card title={h.beforeNext}>
            <p><NameIn text={td(next.note)} /></p>
            <p className="muted">{td(next.location)}</p>
          </Card>
        )}
        <Card><ClinicContact /></Card>
      </div>
      </>}
    </>
  )
}
