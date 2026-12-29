import { ReachPractice } from '../components/Reach'
import { providerById } from '../components/Provider'
import { useEffect, useId, useState } from 'react'
import { link } from '../nav'
import type { Appointment } from '../data/patient'
import type { StepLink, Summary } from '../data/summaries'
import { providers } from '../data/patient'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { LargePrint } from '../components/LargePrint'
import { useT } from '../i18n'
import { Card, PageHead, ReadAloud } from '../components/ui'
import { NameIn, PersonLink } from '../components/PersonLink'
import { Terms, WordList } from '../components/Terms'
import { Reveal } from '../components/Reveal'
import { fmtDate } from '../lib'

/**
 * One past visit, #appointments/summary-<visit>: why, what was decided, next
 * steps and the doctor's note. There's no setting to hide it, because patients
 * have a right to their notes.
 */
export function VisitSummary({ visit, summary }: { visit: Appointment; summary: Summary }) {
  const { data, log, recordId, prefs, setPref } = usePortal()
  const { t, td } = useT()
  const { practice } = useConfig()
  const x = t.summary, p = data.patient
  const [withNote, setWithNote] = useState(true)
  const doc = providers.find(d => d.id === visit.providerId)!.name
  const about = x.about(td(visit.type), doc, fmtDate(visit.start.slice(0, 10)))
  useEffect(() => { log('VISIT_SUMMARY_OPENED', `appointment/${visit.id}`) }, [visit.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const print = () => { log('VISIT_SUMMARY_PRINTED', `appointment/${visit.id}`); window.print() }

  const helpText = [summary.watch && td(summary.watch), `${x.call} ${practice.phone}.`, x.emergency].filter(Boolean).join(' ')
  const spoken = [`${x.title}. ${about}`, ...(prefs.easyRead ? summary.easy.map(td) : [
    `${x.why}. ${td(summary.why)}`, `${x.decided}. ${summary.decided.map(td).join(' ')}`, `${x.steps}. ${summary.steps.map(s => td(s.text)).join(' ')}`,
  ]), `${x.help}. ${helpText}`].join(' ')

  return (
    <div className="summary">
      <a className="back no-print" href={link('appointments')}>{x.back}</a>
      <p className="print-only">{practice.name} · {practice.phone}<br /><PersonLink recordId={recordId} />, {t.dob(fmtDate(p.dob))}</p>
      <PageHead title={x.title} lead={<NameIn text={about} />} />
      <div className="row between no-print">
        <label className="switch">
          <input type="checkbox" role="switch" name="easy" checked={prefs.easyRead} onChange={e => setPref('easyRead', e.target.checked)} />
          <span>{t.easy.toggle}</span>
        </label>
        <ReadAloud text={spoken} name={x.title} />
      </div>
      <Reveal>{prefs.easyRead && <Card title={t.easy.heading}><ul className="plain-list easy">{summary.easy.map(e => <li key={e}><NameIn text={td(e)} /></li>)}</ul></Card>}</Reveal>

      <div className="print-bar no-print" role="group" aria-label={x.print}>
        <button className="btn ghost" onClick={print}>{x.print}</button>
        <label className="checkline"><input type="checkbox" name="with-note" checked={withNote} onChange={e => setWithNote(e.target.checked)} /><span>{x.withNote}</span></label>
        <LargePrint />
        <p className="muted small">{x.paper}</p>
      </div>

      <Card title={x.why}><p><NameIn text={td(summary.why)} /></p></Card>
      <Card title={x.decided}><ul className="plain-list">{summary.decided.map(d => <li key={d}><NameIn text={td(d)} /></li>)}</ul></Card>
      <Card title={x.steps}><ol className="plain-list">{summary.steps.map(s => <Step key={s.text} text={td(s.text)} to={s.to} />)}</ol></Card>
      <Card title={x.help}>
        {summary.watch && <p><NameIn text={td(summary.watch)} /></p>}
        <p>{x.call} {practice.phone}. <strong>{x.emergency}</strong></p>
        <div className="no-print"><ReachPractice providerId={visit.providerId} /></div>
      </Card>

      <Card title={x.note} className={withNote ? undefined : 'no-print'}>
        <p className="muted small"><NameIn text={x.noteLead(doc)} /> <span className="no-print">{x.tapWords}</span></p>
        <div className="no-print"><ReadAloud text={summary.note.map(n => n.join('. ')).join(' ')} name={x.note} voice="en-US" /></div>
        {/* The doctor wrote this in English, so screen readers should read it in English on a Spanish page too. */}
        <div lang="en" className="doctor-note">
          {summary.note.map(([part, text]) => <section key={part}><h3>{part}</h3><p><Terms text={text} /></p></section>)}
        </div>
        <WordList texts={summary.note.map(n => n[1])} title={x.words} />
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
  const { t, td } = useT()
  const x = t.summary, id = useId()
  const target = (): [href: string, label: string] | null => {
    if (!to) return null
    if (to.go === 'results') return [link('results', to.id), x.toResults]
    if (to.go === 'medications') return [link('medications'), x.toMedicines]
    if (to.go === 'record') return [link('record'), x.toRecord]
    if (to.go === 'message') return [link('messages', `new-${to.providerId}`), x.toMessage(td(providerById(to.providerId)?.name ?? ''))]
    if (to.go === 'visit' && appointments.some(a => a.id === to.id && a.status === 'Upcoming')) return [link('appointments', to.id), x.toVisit]
    return features.booking ? [link('appointments', `new-${to.providerId}`), x.toBook] : null
  }
  const go = target()
  return (
    <li>
      <span id={id} className="step-text"><NameIn text={text} /></span>
      {go && <a className="btn ghost sm no-print" href={go[0]} aria-describedby={id}>{go[1]}</a>}
    </li>
  )
}
