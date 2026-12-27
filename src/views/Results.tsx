import { useEffect, useRef, useState } from 'react'
import { trendFor, rangeText, type LabResult } from '../fhir/results'
import { explain } from '../fhir/explain'
import { followUpFor, isOpen, trackerStep, type FollowUp } from '../fhir/followup'
import { usePortal } from '../store'
import { Badge, Card, PageHead } from '../components/ui'
import { BookForm, type BookPreset } from './Appointments'
import { cx, fmtDate, fmtDay, fmtTime } from '../lib'

/** Small SVG trend line drawn at its own width. */
export function Trend({ points, goal, label }: { points: { date: string; value: number }[]; goal?: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(320)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth || 320))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const h = 170, pad = { l: 34, r: 16, t: 18, b: 28 }
  const vals = points.map(p => p.value).concat(goal ?? [])
  const lo = Math.floor(Math.min(...vals) - 0.5), hi = Math.ceil(Math.max(...vals) + 0.3)
  const x = (i: number) => pad.l + (i * (w - pad.l - pad.r)) / Math.max(points.length - 1, 1)
  const y = (v: number) => pad.t + ((hi - v) * (h - pad.t - pad.b)) / (hi - lo)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('')
  const month = (s: string) => new Date(`${s}-01T00:00`).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
  return (
    <div ref={ref} className="trend">
      <svg width={w} height={h} role="img" aria-label={`${label}: ${points.map(p => `${month(p.date)} ${p.value}`).join(', ')}`}>
        {goal !== undefined && (
          <g className="goal">
            <line x1={pad.l} x2={w - pad.r} y1={y(goal)} y2={y(goal)} />
            <text x={w - pad.r} y={y(goal) - 6} textAnchor="end">Goal under {goal}</text>
          </g>
        )}
        <path d={d} className="line" />
        {points.map((p, i) => (
          <g key={p.date}>
            <circle cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 6 : 4} className={cx('dot', i === points.length - 1 && 'last')} />
            <text x={x(i)} y={y(p.value) - 11} textAnchor="middle" className="val">{p.value}</text>
            <text x={x(i)} y={h - 8} textAnchor="middle" className="axis">{month(p.date)}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

export const A1C_LOINC = '4548-4'

function RangeBar({ r }: { r: LabResult }) {
  const lo = r.low ?? 0
  const hi = r.high ?? Math.max(lo * 2, r.value * 1.2)
  const span = hi - lo || hi || 1
  const min = Math.max(0, lo - span * 0.5), max = hi + span * 0.5
  const pct = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`
  return (
    <div className="range" aria-hidden="true">
      <span className="range-ok" style={{ left: pct(lo), width: `calc(${pct(hi)} - ${pct(lo)})` }} />
      <span className={cx('range-pt', r.flag !== 'normal' && 'off')} style={{ left: pct(r.value) }} />
    </div>
  )
}

const flagBadge = (r: LabResult) =>
  r.flag === 'high' ? <Badge tone="warn">High</Badge> : r.flag === 'low' ? <Badge tone="warn">Low</Badge> : r.flag === 'normal' ? <Badge tone="good">Normal</Badge> : <Badge>No range</Badge>

function Tracker({ f }: { f: FollowUp }) {
  const step = trackerStep(f)
  const labels = ['Result released', f.kind === 'booked' ? `Booked for ${fmtDay(f.appt.start)}` : 'Follow-up booked', 'Visit done']
  return (
    <ol className="tracker" aria-label="Follow-up progress">
      {labels.map((l, i) => (
        <li key={l} className={cx(i + 1 <= step && 'on')} aria-current={i + 1 === step ? 'step' : undefined}>{l}</li>
      ))}
    </ol>
  )
}

function FollowUpStatus({ r, f, onBook }: { r: LabResult; f: FollowUp; onBook: () => void }) {
  const { setAppointments, log, toast } = usePortal()
  const complete = () => {
    if (f.kind !== 'booked') return
    setAppointments(list => list.map(a => (a.id === f.appt.id ? { ...a, status: 'Completed' } : a)))
    log('FOLLOWUP_COMPLETED', `appointment/${f.appt.id}`)
    toast(`Follow-up for ${r.name.toLowerCase()} marked done.`)
  }
  switch (f.kind) {
    case 'not-needed':
      return <div className="fu"><span className="muted small">No follow-up needed.</span><button className="link-btn" onClick={onBook}>Book one anyway</button></div>
    case 'suggested':
      return <div className="fu"><Badge tone="warn">Follow-up suggested</Badge><button className="btn primary sm" onClick={onBook}>Book a follow-up</button></div>
    case 'cancelled':
      return <div className="fu"><Badge tone="bad">Follow-up cancelled</Badge><button className="btn primary sm" onClick={onBook}>Book again</button></div>
    case 'booked':
      return (
        <div className="fu col">
          <Tracker f={f} />
          <span className="small">{f.appt.type} on {fmtDay(f.appt.start)} at {fmtTime(f.appt.start)}. <a href="#appointments">See appointments</a></span>
          <button className="link-btn" onClick={complete}>Mark visit done (demo)</button>
        </div>
      )
    case 'done':
      return <div className="fu col"><Tracker f={f} /><span className="small done-txt">Follow-up done on {fmtDay(f.appt.start)}.</span></div>
  }
}

function ResultItem({ r }: { r: LabResult }) {
  const { appointments, whose, self, data } = usePortal()
  const [booking, setBooking] = useState(false)
  const f = followUpFor(r.id, r.flag, appointments)
  const e = explain(r, whose)
  const preset: BookPreset = {
    providerId: data.patient.pcpId, type: 'Results follow-up', resultIds: [r.id],
    reason: `Go over ${self ? 'my' : `${data.patient.preferred}'s`} ${r.name} result from ${fmtDate(r.date)}`, title: `Book a follow-up for ${r.name}`,
  }
  return (
    <li className="result">
      <div className="result-top">
        <div><h3>{r.name}</h3><span className="muted small"> · {fmtDate(r.date)}</span></div>
        <div className="result-val"><strong>{r.value}</strong> <span className="muted">{r.unit}</span> {flagBadge(r)}</div>
      </div>
      <RangeBar r={r} />
      <p className="muted small range-txt">Normal range: {rangeText(r)}</p>
      {/* Plain-language explanation, rendered as text */}
      <div className="explain">
        <p className="explain-h">{e.status}</p>
        <p><strong>What it measures.</strong> {e.meaning}</p>
        <p>{e.comparison}{e.context ? ` ${e.context}` : ''}</p>
        <p className="muted">{e.nextStep}</p>
      </div>
      <FollowUpStatus r={r} f={f} onBook={() => setBooking(true)} />
      {booking && <BookForm preset={preset} taken={appointments.map(a => a.start)} onDone={() => setBooking(false)} />}
    </li>
  )
}

export function Results() {
  const { appointments, log, results, whose, self, data } = usePortal()
  const { reports, observations } = results
  const doctor = self ? 'your doctor' : `${data.patient.preferred}'s doctor`
  const a1cTrend = trendFor(observations, A1C_LOINC)
  const [open, setOpen] = useState(reports[0]?.id ?? '')
  const tracked = reports.flatMap(rep => rep.results.map(r => ({ r, f: followUpFor(r.id, r.flag, appointments) })))
    .filter(x => x.f.kind !== 'not-needed')
  const openCount = tracked.filter(x => isOpen(x.f)).length

  const toggle = (id: string) => {
    const next = open === id ? '' : id
    setOpen(next)
    if (next) log('VIEW', `DiagnosticReport/${id}`)
  }

  return (
    <>
      <PageHead
        title="Test results"
        lead={`Each result comes with a plain-language note on what it means. You may see results before ${doctor} has, and the page says so when that's the case.`}
      />

      {reports.length === 0 && (
        <Card title="No results yet"><p>{whose} test results will show here once the lab releases them.</p></Card>
      )}

      {reports.length > 0 && <Card title={`${whose} follow-ups`} aside={<Badge tone={openCount ? 'warn' : 'good'}>{openCount ? `${openCount} open` : 'All done'}</Badge>}>
        {tracked.length ? (
          <ul className="list">
            {tracked.map(({ r, f }) => (
              <li key={r.id}>
                <span><strong>{r.name}</strong> <span className="muted small">{r.value} {r.unit}, {fmtDate(r.date)}</span></span>
                <Badge tone={f.kind === 'done' ? 'good' : f.kind === 'booked' ? 'info' : f.kind === 'cancelled' ? 'bad' : 'warn'}>
                  {f.kind === 'done' ? 'Done' : f.kind === 'booked' ? `Booked ${fmtDate(f.appt.start)}` : f.kind === 'cancelled' ? 'Cancelled' : 'Not booked yet'}
                </Badge>
              </li>
            ))}
          </ul>
        ) : <p className="muted">Nothing to follow up on.</p>}
        <p className="muted small">A follow-up stays open until the visit is done. Cancel the visit and it opens again.</p>
      </Card>}

      {a1cTrend.length > 1 && (
        <Card title="Hemoglobin A1c over time" aside={<Badge tone="good">Improving</Badge>}>
          <Trend points={a1cTrend} goal={7} label="Hemoglobin A1c, %" />
        </Card>
      )}

      {reports.map(rep => {
        const flagged = rep.results.filter(r => r.flag !== 'normal').length
        const isOpenPanel = open === rep.id
        return (
          <section key={rep.id} className="card panel">
            <h2 className="panel-h"><button className="panel-head" aria-expanded={isOpenPanel} aria-controls={`panel-${rep.id}`} onClick={() => toggle(rep.id)}>
              <span>
                <strong>{rep.name}</strong><span className="muted"> · {fmtDate(rep.date)}</span><br />
                <span className="small muted">{rep.reviewedBy ? `Reviewed by ${rep.reviewedBy}` : `Not reviewed by ${doctor} yet`}</span>
              </span>
              {flagged ? <Badge tone="warn">{flagged} outside range</Badge> : <Badge tone="good">All in range</Badge>}
            </button></h2>
            {isOpenPanel && (
              <div id={`panel-${rep.id}`} className="panel-body">
                {rep.reviewedBy && rep.conclusion
                  ? <p className="note"><strong>Note from {rep.reviewedBy}:</strong> {rep.conclusion}</p>
                  : <p className="note unreviewed"><strong>{doctor[0].toUpperCase() + doctor.slice(1)} hasn't reviewed these yet.</strong> The notes below explain each number in plain language in the meantime. The care team will send a message if anything needs action.</p>}
                <ul className="results">{rep.results.map(r => <ResultItem key={r.id} r={r} />)}</ul>
              </div>
            )}
          </section>
        )
      })}

      <p className="muted small">These notes are general information to help you read your results, not medical advice. For questions about your care, message your care team. In an emergency, call 911.</p>
    </>
  )
}
