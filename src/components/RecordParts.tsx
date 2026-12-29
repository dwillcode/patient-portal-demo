import type { ReactNode } from 'react'
import { usePortal } from '../store'
import { useT } from '../i18n'
import { providers } from '../data/patient'
import { fmtDate, num } from '../lib'
import { rangeText } from '../fhir/results'
import { testName } from '../fhir/explain'
import { allowed, pastVisits, type Part } from '../portable'
import { Masked } from './ui'
import { NameIn, PersonLink } from './PersonLink'
import { Terms, WordList } from './Terms'

/** Hidden on screen until someone asks, but printed, because a doctor needs it on paper. */
function PrintedId({ label, value, visible }: { label: string; value: string; visible?: number }) {
  return <><span className="no-print"><Masked label={label} value={value} visible={visible} /></span><span className="print-only mono">{value}</span></>
}

/** The chosen parts of the open record: what prints, and what someone with a share code would see. */
export function RecordParts({ parts }: { parts: Part[] }) {
  const { data, access, appointments, results } = usePortal()
  const { t, td } = useT()
  const x = t.take, r = t.record, s = t.summary, p = data.patient
  const visits = pastVisits(appointments)
  const list = (items: ReactNode[]) => (items.length ? <ul className="plain-list tight">{items.map((i, n) => <li key={n}>{i}</li>)}</ul> : <p className="muted">{r.noneOnFile}</p>)
  const body: Record<Part, () => ReactNode> = {
    about: () => (
      <dl className="facts">
        <div><dt>{r.mrn}</dt><dd><PrintedId label={r.mrnLabel} value={p.mrn} /></dd></div>
        <div><dt>{r.phone}</dt><dd><PrintedId label={r.phoneLabel} value={p.phone} /></dd></div>
        <div><dt>{r.address}</dt><dd><PrintedId label={r.addressLabel} value={p.address} visible={5} /></dd></div>
        <div><dt>{r.pcp}</dt><dd><NameIn text={p.pcp} /></dd></div>
      </dl>
    ),
    allergies: () => (data.summary.allergies.length ? list(data.summary.allergies.map(a => <><strong>{td(a.name)}</strong>: {td(a.reaction)}, {td(a.severity).toLowerCase()}</>)) : <p className="muted">{r.noAllergies}</p>),
    conditions: () => list(data.summary.conditions.map(c => <Terms text={td(c)} />)),
    medications: () => list(data.medications.map(m => <><strong><Terms text={`${m.name}, ${td(m.dose)}`} /></strong><br /><Terms text={td(m.directions)} /></>)),
    immunizations: () => list(data.summary.immunizations.map(i => <><Terms text={td(i.name)} />, {fmtDate(i.date)}</>)),
    vitals: () => list(data.summary.vitals.map(v => <><Terms text={`${td(v.label)}: ${v.value} ${v.unit === 'in' ? x.inches : v.unit}`} />, {fmtDate(v.date)}</>)),
    results: () => list([...results.observations].sort((a, b) => b.date.localeCompare(a.date)).map(o => <><Terms text={`${testName(o)}: ${num(o.value)} ${o.unit}`} />, {fmtDate(o.date)}<br /><span className="muted small"><Terms text={`${x.flag[o.flag]} ${rangeText(o)}`} /></span></>)),
    visits: () => (visits.length ? <>
      {visits.map(({ visit, summary }) => (
        <div key={visit.id} className="part-visit">
          <h4><Terms text={td(visit.type)} />, {fmtDate(visit.start.slice(0, 10))}</h4>
          <p><NameIn text={t.appts.withDoc(providers.find(d => d.id === visit.providerId)!.name)} /></p>
          <p><strong>{s.why}:</strong> <NameIn text={td(summary.why)} /></p>
          <p><strong>{s.decided}:</strong> <NameIn text={summary.decided.map(td).join(' ')} /></p>
          <p><strong>{s.steps}:</strong> <NameIn text={summary.steps.map(i => td(i.text)).join(' ')} /></p>
          <p><strong>{s.note}:</strong></p>
          <div lang="en" className="doctor-note">{summary.note.map(([part, text]) => <p key={part}><strong>{part}:</strong> <Terms text={text} /></p>)}</div>
        </div>
      ))}
      <WordList texts={visits.flatMap(v => v.summary.note.map(n => n[1]))} title={x.words} />
    </> : <p className="muted">{r.noneOnFile}</p>),
  }
  return (
    <div className="record-parts">
      <p><strong><PersonLink recordId={p.id} /></strong>, {t.dob(fmtDate(p.dob))}</p>
      {allowed(access, parts).map(k => <section key={k}><h3>{x.parts[k]}</h3>{body[k]()}</section>)}
    </div>
  )
}
