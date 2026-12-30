import { OnThisPage } from '../components/Jump'
import { WithStop } from '../guide/Guide'
import { takenTimes } from '../visits'
import { ReachPractice } from '../components/Reach'
import { TrendTable } from '../components/TrendTable'
import { Reveal } from '../components/Reveal'
import { ProviderPhoto, providerByName } from '../components/Provider'
import { Terms, TermScope } from '../components/Terms'
import { NameIn } from '../components/PersonLink'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { trendFor, rangeText, type LabResult } from '../fhir/results'
import { explain, explainEasy, testName } from '../fhir/explain'
import { followUpFor, isOpen, trackerStep, type FollowUp } from '../fhir/followup'
import { useMotionOK, usePortal } from '../store'
import { link, routeItem, useFocusItem } from '../nav'
import { Badge, Card, PageHead, ReadAloud } from '../components/ui'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { BookForm, type BookPreset } from './Appointments'
import { cx, fmtDate, fmtDay, fmtTime, num } from '../lib'
import { localeTag } from '../i18n'

/** Small SVG trend line drawn at its own width. */
export function Trend({ points, goal, label }: { points: { date: string; value: number }[]; goal?: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const { t } = useT()
  const animate = useMotionOK()
  const [w, setW] = useState(320)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || 320))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const h = 170, pad = { l: 34, r: 26, t: 18, b: 28 }
  const vals = points.map(p => p.value).concat(goal ?? [])
  const lo = Math.floor(Math.min(...vals) - 0.5), hi = Math.ceil(Math.max(...vals) + 0.3)
  const x = (i: number) => pad.l + (i * (w - pad.l - pad.r)) / Math.max(points.length - 1, 1)
  const y = (v: number) => pad.t + ((hi - v) * (h - pad.t - pad.b)) / (hi - lo)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('')
  const month = (s: string) => new Date(`${s}-01T00:00`).toLocaleDateString(localeTag(), { month: 'short', year: '2-digit' })
  return (
    // The chart's full data is in its aria-label from the first render; the animation is visual only.
    <div ref={ref} className={cx('trend', animate && 'animate')} data-animate={animate}>
      <svg width={w} height={h} role="img" aria-label={`${label}: ${points.map(p => `${month(p.date)} ${num(p.value)}`).join(', ')}`}>
        {goal !== undefined && (
          <g className="goal">
            <line x1={pad.l} x2={w - pad.r} y1={y(goal)} y2={y(goal)} />
            <text x={pad.l} y={y(goal) + (points[0].value > goal ? 16 : -6)}>{t.results.goal(goal)}</text>
          </g>
        )}
        <path d={d} className="line" pathLength={1} />
        {points.map((p, i) => (
          <g key={p.date} className="pt" style={{ '--i': i } as CSSProperties}>
            <circle cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 6 : 4} className={cx('dot', i === points.length - 1 && 'last')} />
            <text x={x(i)} y={y(p.value) - 11} textAnchor="middle" className="val">{num(p.value)}</text>
            <text x={x(i)} y={h - 8} textAnchor="middle" className="axis">{month(p.date)}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export const A1C_LOINC = '4548-4'

function RangeBar({ r }: { r: LabResult }) {
  const animate = useMotionOK()
  const lo = r.low ?? 0
  const hi = r.high ?? Math.max(lo * 2, r.value * 1.2)
  const span = hi - lo || hi || 1
  const min = Math.max(0, lo - span * 0.5), max = hi + span * 0.5
  const pct = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`
  return (
    <div className={cx('range', animate && 'animate')} aria-hidden="true" data-animate={animate}>
      <span className="range-ok" style={{ left: pct(lo), width: `calc(${pct(hi)} - ${pct(lo)})` }} />
      <span className={cx('range-pt', r.flag !== 'normal' && 'off')} style={{ left: pct(r.value) }} />
    </div>
  )
}

function FlagBadge({ r }: { r: LabResult }) {
  const { t } = useT()
  return r.flag === 'high' ? <Badge tone="warn">{t.results.high}</Badge> : r.flag === 'low' ? <Badge tone="warn">{t.results.low}</Badge>
    : r.flag === 'normal' ? <Badge tone="good">{t.results.normal}</Badge> : <Badge>{t.results.noRange}</Badge>
}

function Tracker({ f }: { f: FollowUp }) {
  const { t } = useT()
  const step = trackerStep(f)
  const labels = [t.results.released, f.kind === 'booked' ? t.results.bookedFor(fmtDay(f.appt.start)) : t.results.fuBooked, t.results.visitDone]
  return (
    <ol className="tracker" aria-label={t.results.tracker}>
      {labels.map((l, i) => (
        <li key={l} className={cx(i + 1 <= step && 'on')} aria-current={i + 1 === step ? 'step' : undefined}>{l}</li>
      ))}
    </ol>
  )
}

/** Books a follow-up for one named result. The ways to reach the clinic instead when online booking is off or this account can't open visits. */
function BookFollowUp({ r, onBook, open }: { r: LabResult; onBook: () => void; open?: boolean }) {
  const { canSee, data } = usePortal()
  const { t } = useT()
  const { features } = useConfig()
  const label = t.results.presetTitle(testName(r))
  return features.booking && canSee('appointments')
    ? <button type="button" className="btn primary sm" aria-expanded={open} onClick={onBook}>{label}</button>
    : <ReachPractice providerId={data.patient.pcpId} about={label} />
}

function usePreset(r: LabResult): BookPreset {
  const { who, data } = usePortal()
  const { t } = useT()
  const name = testName(r)
  return {
    providerId: data.patient.pcpId, type: 'Results follow-up', resultIds: [r.id],
    reason: t.results.presetReason(who, name, fmtDate(r.date)), title: t.results.presetTitle(name),
  }
}

/** One line of the follow-up list. If nothing is booked, the visit can be booked right here. */
function FollowUpRow({ r, f }: { r: LabResult; f: FollowUp }) {
  const { allAppointments } = usePortal()
  const { t } = useT()
  const x = t.results
  const preset = usePreset(r)
  const [booking, setBooking] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  const unbooked = f.kind === 'suggested' || f.kind === 'cancelled'
  const focus = (sel: string) => setTimeout(() => row.current?.querySelector<HTMLElement>(sel)?.focus(), 0)
  const toggle = () => { setBooking(!booking) }
  // Closing the form returns to the line it came from, which now says whether a visit is booked.
  const done = () => { setBooking(false); focus('.fu-name') }
  return (
    <li ref={row} data-followup={r.id}>
      <span className="fu-name" tabIndex={-1}><strong><Terms text={testName(r)} /></strong> <span className="muted small">{num(r.value)} <Terms text={r.unit} />, {fmtDate(r.date)}</span></span>
      <span className="fu">
        <Badge tone={f.kind === 'done' ? 'good' : f.kind === 'booked' ? 'info' : f.kind === 'cancelled' ? 'bad' : 'warn'}>
          {f.kind === 'done' ? x.done : f.kind === 'booked' ? x.booked(fmtDate(f.appt.start)) : f.kind === 'cancelled' ? x.cancelled : x.notBooked}
        </Badge>
        {unbooked && <BookFollowUp r={r} open={booking} onBook={toggle} />}
      </span>
      <div className="fu-form"><Reveal>{booking && unbooked && <BookForm preset={preset} taken={takenTimes(allAppointments)} onDone={done} />}</Reveal></div>
    </li>
  )
}

function FollowUpStatus({ r, f, onBook }: { r: LabResult; f: FollowUp; onBook: () => void }) {
  const { setAppointments, log, toast, canSee } = usePortal()
  const { t, td } = useT()
  const { features } = useConfig()
  const x = t.results
  const complete = () => {
    if (f.kind !== 'booked') return
    setAppointments(list => list.map(a => (a.id === f.appt.id ? { ...a, status: 'Completed' } : a)))
    log('FOLLOWUP_COMPLETED', `appointment/${f.appt.id}`)
    toast(x.markedDone(testName(r)))
  }
  switch (f.kind) {
    case 'not-needed':
      return <div className="fu"><span className="muted small">{x.notNeeded}</span>{features.booking && canSee('appointments') && <button className="link-btn" onClick={onBook}>{x.bookAnyway}</button>}</div>
    case 'suggested':
      return <div className="fu"><Badge tone="warn">{x.suggested}</Badge><BookFollowUp r={r} onBook={onBook} /></div>
    case 'cancelled':
      return <div className="fu"><Badge tone="bad">{x.fuCancelled}</Badge><BookFollowUp r={r} onBook={onBook} /></div>
    case 'booked':
      return (
        <div className="fu col">
          <Tracker f={f} />
          <span className="small">{x.bookedLine(td(f.appt.type), fmtDay(f.appt.start), fmtTime(f.appt.start))} <a href="#appointments">{x.seeAppts}</a></span>
          <button className="link-btn" onClick={complete}>{x.markDone}</button>
        </div>
      )
    case 'done':
      return <div className="fu col"><Tracker f={f} /><span className="small done-txt">{x.doneOn(fmtDay(f.appt.start))}</span></div>
  }
}

function ResultItem({ r }: { r: LabResult }) {
  const { appointments, allAppointments, who, prefs } = usePortal()
  const { t } = useT()
  const [booking, setBooking] = useState(false)
  const f = followUpFor(r.id, r.flag, appointments)
  const name = testName(r)
  const e = explain(r, who)
  const easy = explainEasy(r, who)
  const preset = usePreset(r)
  const spoken = prefs.easyRead
    ? `${name}. ${easy.status} ${easy.checks} ${easy.next}`
    : `${name}. ${e.status}. ${t.results.whatItMeasures} ${e.meaning} ${e.comparison}${e.context ? ` ${e.context}` : ''} ${e.nextStep}`
  return (
    <li className="result">
      <div className="result-top">
        <div><h3 data-item={r.id} tabIndex={-1}><Terms text={name} /></h3><span className="muted small"> · {fmtDate(r.date)}</span></div>
        <div className="result-val"><strong>{num(r.value)}</strong> <span className="muted"><Terms text={r.unit} /></span> <FlagBadge r={r} /></div>
      </div>
      <RangeBar r={r} />
      <p className="muted small range-txt"><Terms text={t.results.normalRange(rangeText(r))} /></p>
      {/* Plain-language explanation, rendered as text */}
      {prefs.easyRead ? (
        <div className="explain easy">
          <p className="explain-h">{t.easy.heading}</p>
          <p><NameIn text={easy.status} /></p>
          <p>{easy.checks}</p>
          <p>{easy.next}</p>
          <ReadAloud text={spoken} name={name} />
        </div>
      ) : (
        <div className="explain">
          <p className="explain-h">{e.status}</p>
          <p><strong>{t.results.whatItMeasures}</strong> <Terms text={e.meaning} /></p>
          <p><NameIn text={e.comparison} />{e.context && <> <Terms text={e.context} /></>}</p>
          <p className="muted">{e.nextStep}</p>
          <ReadAloud text={spoken} name={name} />
        </div>
      )}
      <FollowUpStatus r={r} f={f} onBook={() => setBooking(true)} />
      <Reveal>{booking && <BookForm preset={preset} taken={takenTimes(allAppointments)} onDone={() => { setBooking(false); window.setTimeout(() => document.querySelector<HTMLElement>(`[data-item="${r.id}"]`)?.focus(), 0) }} />}</Reveal>
    </li>
  )
}

export function Results() {
  const { appointments, log, results, who, prefs, setPref, waiting, showEarly, markSeen } = usePortal()
  const { t, td } = useT()
  const x = t.results
  const { reports, observations } = results
  const a1cTrend = trendFor(observations, A1C_LOINC)
  // #results/<report> or #results/<result> opens that report and puts focus on it.
  const [linked] = useState(() => {
    const id = routeItem()
    if (!id || id === 'a1c-table') return { report: '', item: id }
    const rep = reports.find(r => r.id === id) ?? reports.find(r => r.results.some(x => x.id === id))
    return rep ? { report: rep.id, item: id } : { report: '', item: '' }
  })
  const [open, setOpen] = useState(linked.report || (reports[0]?.id ?? ''))
  useEffect(() => { if (linked.report) log('VIEW', `DiagnosticReport/${linked.report}`) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) markSeen(open) }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  useFocusItem(linked.item, !!linked.report)
  const tracked = reports.flatMap(rep => rep.results.map(r => ({ r, f: followUpFor(r.id, r.flag, appointments) })))
    .filter(y => y.f.kind !== 'not-needed')
  const openCount = tracked.filter(y => isOpen(y.f)).length

  const toggle = (id: string) => {
    const next = open === id ? '' : id
    setOpen(next)
    if (next) log('VIEW', `DiagnosticReport/${id}`)
  }

  return (
    <>
      <PageHead
        title={x.title}
        lead={<NameIn text={x.lead(who)} />}
        action={reports.length > 0 && (
          <WithStop id="results"><label className="switch">
            <input type="checkbox" role="switch" checked={prefs.easyRead} onChange={e => setPref('easyRead', e.target.checked)} />
            <span>{t.easy.toggle}</span>
          </label></WithStop>
        )}
      />
      <OnThisPage />

      {waiting.length > 0 && (
        <Card title={t.choices.waitingH(waiting.length)}>
          <p>{t.choices.waitingBody}</p>
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => {
              const id = waiting[0].id
              waiting.forEach(r => { showEarly(r.id); log('VIEW', `DiagnosticReport/${r.id}`) })
              setOpen(id)
              setTimeout(() => document.querySelector<HTMLElement>(`[data-item="${id}"]`)?.focus(), 0)
            }}>{t.choices.showNow}</button>
            <a href={link('choices', 'results')}>{t.choices.change}</a>
          </div>
        </Card>
      )}
      {reports.length === 0 && !waiting.length && (
        <Card title={x.none}><p><NameIn text={x.noneBody(who)} /></p></Card>
      )}

      {reports.length > 0 && <Card title={<NameIn text={x.followUps(who)} />} aside={<Badge tone={openCount ? 'warn' : 'good'}>{openCount ? x.open(openCount) : x.allDone}</Badge>}>
        {tracked.length ? (
          <ul className="list">
            {tracked.map(({ r, f }) => <FollowUpRow key={r.id} r={r} f={f} />)}
          </ul>
        ) : <p className="muted">{x.nothing}</p>}
        <p className="muted small">{x.staysOpen}</p>
      </Card>}

      {a1cTrend.length > 1 && (
        <Card stop="chart" title={x.a1cOverTime} aside={a1cTrend[a1cTrend.length - 1].value < a1cTrend[0].value && <Badge tone="good">{x.improving}</Badge>}>
          <Trend points={a1cTrend} goal={7} label={t.home.a1c} />
          <TrendTable points={a1cTrend} goal={7} unit="%" label={x.a1cOverTime} start={linked.item === 'a1c-table'} />
        </Card>
      )}

      {reports.map(rep => {
        const flagged = rep.results.filter(r => r.flag !== 'normal').length
        const isOpenPanel = open === rep.id
        return (
          <TermScope key={rep.id}><section className="card panel">
            <h2 className="panel-h"><button data-item={rep.id} className="panel-head" aria-expanded={isOpenPanel} aria-controls={`panel-${rep.id}`} onClick={() => toggle(rep.id)}>
              <span>
                <strong>{td(rep.name)}</strong><span className="muted"> · {fmtDate(rep.date)}</span><br />
                <span className="small muted">{rep.reviewedBy ? x.reviewedBy(rep.reviewedBy) : x.notReviewed(who)}</span>
              </span>
              {flagged ? <Badge tone="warn">{x.outside(flagged)}</Badge> : <Badge tone="good">{x.allIn}</Badge>}
            </button></h2>
            <Reveal>{isOpenPanel && (
              <div id={`panel-${rep.id}`} className="panel-body">
                {rep.reviewedBy && rep.conclusion
                  ? <div className="note prov"><ProviderPhoto id={providerByName(rep.reviewedBy)?.id ?? ''} size={44} /><p><strong><NameIn text={x.noteFrom(rep.reviewedBy)} /></strong> <Terms text={td(rep.conclusion)} /></p></div>
                  : <p className="note unreviewed">{x.notReviewedNote(who, <NameIn text={who.name} />)}</p>}
                <ul className="results">{rep.results.map(r => <ResultItem key={r.id} r={r} />)}</ul>
              </div>
            )}</Reveal>
          </section></TermScope>
        )
      })}

      <p className="muted small">{x.disclaimer}</p>
    </>
  )
}
