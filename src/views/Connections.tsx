import { useEffect, useRef, useState, type FormEvent } from 'react'
import { NameIn } from '../components/PersonLink'
import { Terms, TermScope } from '../components/Terms'
import { Badge, Card, PageHead } from '../components/ui'
import { UrgentNotice } from '../components/UrgentNotice'
import { wholeCare } from '../choices'
import { useConfig } from '../config/live'
import { HOSPITAL, outside } from '../data/outside'
import { useT } from '../i18n'
import { fmtDate, fmtDateTime } from '../lib'
import { link } from '../nav'
import { danger, DEVICES, newReading, parseReading, SAMPLES, type Device, type Reading } from '../readings'
import { usePortal } from '../store'

/** The way in to both pages, on the Health summary. */
export function ConnectCard() {
  const { access, recordId, outsideOn } = usePortal()
  const { features } = useConfig()
  const { t } = useT()
  const x = t.connect
  const readings = features.readings && !!DEVICES[recordId]
  if (!wholeCare(access) || (!features.outside && !readings)) return null
  return (
    <Card title={x.cardH}>
      <p>{x.cardBody}</p>
      <div className="row">
        {features.outside && <a className="btn ghost" href={link('record', 'outside')}>{outsideOn ? x.seeOutside : x.outside}</a>}
        {readings && <a className="btn ghost" href={link('record', 'readings')}>{x.readings}</a>}
      </div>
    </Card>
  )
}

/** #record/outside: a made-up hospital's entries, kept apart from this practice's own. */
export function OutsideRecords() {
  const { access, data, recordId, who, outsideOn, setOutsideOn, log, toast } = usePortal()
  const { t, td } = useT()
  const x = t.connect
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState(false)
  const box = useRef<HTMLInputElement>(null)
  const head = useRef<HTMLHeadingElement>(null)
  const was = useRef(outsideOn)
  useEffect(() => { if (was.current !== outsideOn) head.current?.focus(); was.current = outsideOn }, [outsideOn])
  const entries = outside[recordId] ?? []

  const connect = (e: FormEvent) => {
    e.preventDefault()
    if (!agree) { setError(true); box.current?.focus(); return }
    log('OUTSIDE_CONNECTED', 'outside/example-valley')
    setOutsideOn(true)
  }
  const disconnect = () => { log('OUTSIDE_DISCONNECTED', 'outside/example-valley'); setOutsideOn(false); setAgree(false); toast(x.gone(HOSPITAL)) }
  return (
    <div className="summary">
      <a className="back" href={link('record')}>{t.take.back}</a>
      <PageHead title={x.outsideH} lead={<NameIn text={x.outsideLead(who)} />} />
      <p className="note"><strong>{x.simulated}</strong> {x.outsideSim}</p>
      <TermScope><section className="card">
        <h2 ref={head} tabIndex={-1}>{outsideOn ? x.from(HOSPITAL) : x.connectTo(HOSPITAL)}</h2>
        {outsideOn ? <>
          {entries.length ? (
            <ul className="list outside">
              {entries.map(e => (
                <li key={e.id}>
                  <span><span className="muted small">{x.kinds[e.kind]}</span><br /><strong><Terms text={td(e.name)} /></strong>: <Terms text={td(e.detail)} />, {fmtDate(e.date)}<br /><span className="small">{x.source(HOSPITAL)}</span></span>
                  {e.missing && <Badge tone="warn">{x.missing}</Badge>}
                </li>
              ))}
            </ul>
          ) : <p><NameIn text={x.nothing(data.patient.preferred, HOSPITAL)} /></p>}
          {entries.some(e => e.missing) && <p className="note">{x.missingNote} <a href={link('messages', 'new-nurse')}>{x.tell}</a></p>}
          <p className="muted small">{x.apart}</p>
          <button type="button" className="btn ghost" onClick={disconnect}>{x.disconnect(HOSPITAL)}</button>
        </> : access.relation === 'caregiver' ? <p><NameIn text={x.onlyThey(data.patient.preferred)} /></p> : (
          <form onSubmit={connect} noValidate>
            <p>{x.brings}</p>
            <ul>{x.bringsList.map(b => <li key={b}>{b}</li>)}</ul>
            <p>{x.oneWay}</p>
            <label className="checkline"><input ref={box} type="checkbox" name="agree" checked={agree} aria-invalid={error || undefined} aria-describedby={error ? 'agree-error' : undefined} onChange={e => { setAgree(e.target.checked); setError(false) }} /><span>{x.agree(HOSPITAL)}</span></label>
            {error && <p id="agree-error" className="error" role="alert">{x.mustAgree}</p>}
            <button className="btn primary">{x.connect}</button>
          </form>
        )}
      </section></TermScope>
    </div>
  )
}

/** #record/readings: a made-up blood pressure cuff and glucose meter. */
export function Readings() {
  const { recordId, readings, setReadings, log, who } = usePortal()
  const { t } = useT()
  const { practice } = useConfig()
  const x = t.connect
  const devices = DEVICES[recordId] ?? []
  const [device, setDevice] = useState<Device>(devices[0] ?? 'bp')
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [error, setError] = useState('')
  const [last, setLast] = useState<Reading | null>(null)
  const first = useRef<HTMLInputElement>(null)
  const show = (r: Reading) => (r.device === 'bp' ? `${r.a}/${r.b} mmHg` : `${r.a} mg/dL`)

  const add = (v: { a: number; b?: number }, typed = false) => {
    const r = newReading(device, v, readings.length, typed)
    setReadings(l => [r, ...l]); setLast(r); setError('')
    // The log says a reading was added, never the number.
    log('READING_ADDED', `reading/${device}`)
    if (danger(r)) log('URGENT_NOTICE_SHOWN', `reading/${device}`)
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    const v = parseReading(device, a, b)
    if (!v) { setError(x.badNumber[device]); first.current?.focus(); return }
    add(v, true); setA(''); setB('')
  }
  const risk = last && danger(last)
  const sample = SAMPLES[device].usual
  return (
    <div className="summary">
      <a className="back" href={link('record')}>{t.take.back}</a>
      <PageHead title={x.readingsH} lead={<NameIn text={x.readingsLead(who)} />} />
      <p className="note"><strong>{x.nobody}</strong> {x.nobodyBody(practice.phone)} {t.msgs.first911}</p>
      {risk && <UrgentNotice key={last.id} kind="emergency" body={x.danger[risk](show(last))} />}
      {devices.length === 0 ? <Card><p><NameIn text={x.noDevice(who.name)} /></p></Card> : <>
        <TermScope><section className="card">
          <h2>{x.add}</h2>
          <p className="muted small"><strong>{x.simulated}</strong> {x.deviceSim}</p>
          {devices.length > 1 && <fieldset className="setting"><legend>{x.which}</legend><div className="seg">
            {devices.map(d => <label key={d} className="seg-opt"><input type="radio" name="device" value={d} checked={device === d} onChange={() => { setDevice(d); setA(''); setB(''); setError('') }} /><span>{x.devices[d]}</span></label>)}
          </div></fieldset>}
          <div className="row">
            <button type="button" className="btn primary" onClick={() => add(sample[readings.length % sample.length])}>{x.take[device]}</button>
            <button type="button" className="btn ghost" onClick={() => add(SAMPLES[device].danger)}>{x.tryDanger}</button>
          </div>
          <p role="status" className="reading-saved">{last && !risk && x.saved(show(last))}</p>
          <form onSubmit={save} noValidate className="reading-form">
            <h3>{x.orType}</h3>
            <div className="row">
              <label>{device === 'bp' ? x.top : x.sugar}<input ref={first} name="a" inputMode="numeric" maxLength={3} value={a} aria-invalid={!!error || undefined} aria-describedby={error ? 'reading-error' : undefined} onChange={e => setA(e.target.value)} /></label>
              {device === 'bp' && <label>{x.bottom}<input name="b" inputMode="numeric" maxLength={3} value={b} aria-invalid={!!error || undefined} aria-describedby={error ? 'reading-error' : undefined} onChange={e => setB(e.target.value)} /></label>}
              <button className="btn ghost">{x.save}</button>
            </div>
            {error && <p id="reading-error" className="error" role="alert">{error}</p>}
          </form>
        </section></TermScope>
        <Card title={x.listH}>
          {readings.length ? <ul className="list">
            {readings.map(r => <li key={r.id}><span><strong><Terms text={show(r)} /></strong><br /><span className="muted small">{x.devices[r.device]}, {fmtDateTime(r.at)}, {r.typed ? x.typed : x.fromDevice}</span></span>{danger(r) && <Badge tone="bad">{x.getHelp}</Badge>}</li>)}
          </ul> : <p className="muted">{x.none}</p>}
          <p className="muted small">{x.target}</p>
        </Card>
      </>}
    </div>
  )
}
