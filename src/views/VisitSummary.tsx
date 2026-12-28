import { useEffect, useId, useState } from 'react'
import { link } from '../nav'
import type { Appointment } from '../data/patient'
import type { StepLink, Summary } from '../data/summaries'
import { providers } from '../data/patient'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { Card, PageHead } from '../components/ui'
import { NameIn, PersonLink } from '../components/PersonLink'
import { Terms, useDefinition } from '../components/Terms'
import { findTerms } from '../i18n/glossary'
import { fmtDate } from '../lib'

/**
 * One past visit, #appointments/summary-<visit>: why, what was decided, next
 * steps and the doctor's note. There's no setting to hide it, because patients
 * have a right to their notes.
 */
export function VisitSummary({ visit, summary }: { visit: Appointment; summary: Summary }) {
  const { data, log, recordId } = usePortal()
  const { t, td, lang } = useT()
  const define = useDefinition()
  const { practice } = useConfig()
  const x = t.summary, p = data.patient
  const [withNote, setWithNote] = useState(true)
  const doc = providers.find(d => d.id === visit.providerId)!.name
  const about = x.about(td(visit.type), doc, fmtDate(visit.start.slice(0, 10)))
  useEffect(() => { log('VISIT_SUMMARY_OPENED', `appointment/${visit.id}`) }, [visit.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Definitions can't be opened on paper, so they print as a list.
  const words = [...new Set(summary.note.flatMap(([, text]) => findTerms(text, lang).flatMap(w => w.id ?? [])))].map(define)

  const print = () => { log('VISIT_SUMMARY_PRINTED', `appointment/${visit.id}`); window.print() }

  return (
    <div className="summary">
      <a className="back no-print" href={link('appointments')}>{x.back}</a>
      <p className="print-only">{practice.name} · {practice.phone}<br /><PersonLink recordId={recordId} />, {t.dob(fmtDate(p.dob))}</p>
      <PageHead title={x.title} lead={<NameIn text={about} />} />

      <div className="print-bar no-print" role="group" aria-label={x.print}>
        <button className="btn ghost" onClick={print}>{x.print}</button>
        <label className="checkline"><input type="checkbox" name="with-note" checked={withNote} onChange={e => setWithNote(e.target.checked)} /><span>{x.withNote}</span></label>
        <p className="muted small">{x.paper}</p>
      </div>

      <Card title={x.why}><p><NameIn text={td(summary.why)} /></p></Card>
      <Card title={x.decided}><ul className="plain-list">{summary.decided.map(d => <li key={d}><NameIn text={td(d)} /></li>)}</ul></Card>
      <Card title={x.steps}><ol className="plain-list">{summary.steps.map(s => <Step key={s.text} text={td(s.text)} to={s.to} />)}</ol></Card>
      <Card title={x.help}>
        {summary.watch && <p><NameIn text={td(summary.watch)} /></p>}
        <p>{x.call} <a href={`tel:${practice.phone.replace(/\D/g, '')}`}>{practice.phone}</a>. <strong>{x.emergency}</strong></p>
      </Card>

      <Card title={x.note} className={withNote ? undefined : 'no-print'}>
        <p className="muted small"><NameIn text={x.noteLead(doc)} /> <span className="no-print">{x.tapWords}</span></p>
        {/* The doctor wrote this in English, so screen readers should read it in English on a Spanish page too. */}
        <div lang="en" className="doctor-note">
          {summary.note.map(([part, text]) => <section key={part}><h3>{part}</h3><p><Terms text={text} /></p></section>)}
        </div>
        {words.length > 0 && <div className="print-only"><h3>{x.words}</h3><ul>{words.map(w => <li key={w.term}><strong>{w.term}:</strong> {w.def}</li>)}</ul></div>}
        <p className="no-print ask">{x.wrong} <a href={link('messages', `new-${visit.providerId}`)}>{x.ask}</a></p>
      </Card>
      <p className="print-only small">{withNote && x.printedNote} {x.demo}</p>
    </div>
  )
}

/** A next step and, on screen, a link to where it's done. The link is read with its step, since several can share a label. */
function Step({ text, to }: { text: string; to?: StepLink }) {
  const { appointments } = usePortal()
  const { features } = useConfig()
  const { t } = useT()
  const x = t.summary, id = useId()
  const target = (): [href: string, label: string] | null => {
    if (!to) return null
    if (to.go === 'results') return [link('results', to.id), x.toResults]
    if (to.go === 'medications') return [link('medications'), x.toMedicines]
    if (to.go === 'record') return [link('record'), x.toRecord]
    if (to.go === 'message') return [link('messages', `new-${to.providerId}`), x.toMessage]
    if (to.go === 'visit' && appointments.some(a => a.id === to.id && a.status === 'Upcoming')) return [link('appointments', to.id), x.toVisit]
    return features.booking ? [link('appointments', `new-${to.providerId}`), x.toBook] : null
  }
  const go = target()
  return (
    <li>
      <span id={id}><NameIn text={text} /></span>
      {go && <a className="btn ghost sm no-print" href={go[0]} aria-describedby={id}>{go[1]}</a>}
    </li>
  )
}
