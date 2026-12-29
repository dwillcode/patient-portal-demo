import { useEffect, useRef, useState, type FormEvent } from 'react'
import { link } from '../nav'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { Badge, Card, PageHead } from '../components/ui'
import { NameIn } from '../components/PersonLink'
import { Reveal } from '../components/Reveal'
import { Terms, TermScope } from '../components/Terms'
import { LargePrint } from '../components/LargePrint'
import { plainText } from '../plain-text'
import { RecordParts } from '../components/RecordParts'
import { DEMO_NOW, fmtDay, fmtTime } from '../lib'
import { cleanText } from '../security/sanitize'
import { audit } from '../security/audit'
import { saveFile } from '../visits'
import { fhirFile, PARTS, partsFor, shareCode, SHARE_HOURS, type Part, type Share } from '../portable'

/** The way in, from the Health summary page. */
export function TakeCard() {
  const { t } = useT()
  const { features } = useConfig()
  const x = t.take
  return (
    <Card title={x.cardH} className="no-print">
      <p>{features.sharing ? x.card : x.cardNoShare}</p>
      <div className="row">
        <a className="btn primary" href={link('record', 'download')}>{x.download}</a>
        {features.sharing && <a className="btn ghost" href={link('record', 'share')}>{x.share}</a>}
      </div>
    </Card>
  )
}

/** Checkboxes for the parts this account can see. A name and birth date always go along. */
function PartPicker({ value, onChange, error }: { value: Part[]; onChange: (p: Part[]) => void; error: string }) {
  const { access, data, waiting } = usePortal()
  const { t } = useT()
  const x = t.take, all = partsFor(access)
  return (
    <fieldset className="parts" aria-describedby={`parts-hint${error ? ' parts-error' : ''}`}>
      <legend>{x.which}</legend>
      <p id="parts-hint" className="muted small">{x.always}</p>
      <div className="part-grid">
        {all.map(p => (
          <label key={p} className="checkline"><input type="checkbox" name="part" value={p} aria-invalid={error ? true : undefined} checked={value.includes(p)}
            onChange={e => onChange(all.filter(k => (k === p ? e.target.checked : value.includes(k))))} /><span>{x.parts[p]}</span></label>
        ))}
      </div>
      {access.level === 'limited' && <p className="muted small"><NameIn text={x.limited(data.patient.preferred)} /></p>}
      {access.hidden && all.length < PARTS.length && <p className="muted small"><NameIn text={t.choices.leftOut(data.patient.preferred)} /></p>}
      {waiting.length > 0 && all.includes('results') && <p className="muted small">{t.choices.waitingOut(waiting.length)}</p>}
      {error && <p id="parts-error" className="error" role="alert">{error}</p>}
    </fieldset>
  )
}
const focusParts = () => document.querySelector<HTMLElement>('input[name=part]')?.focus()

/** #record/download: print the record, or save it as a FHIR file. */
export function DownloadRecord() {
  const { access, data, appointments, results, log, toast } = usePortal()
  const { t } = useT()
  const { practice } = useConfig()
  const x = t.take
  const [parts, setParts] = useState<Part[]>(() => partsFor(access))
  const [error, setError] = useState('')
  const ready = () => { if (parts.length) return true; setError(x.pickOne); focusParts(); return false }

  const print = () => { if (!ready()) return; log('RECORD_PRINTED', `record/${parts.join('+')}`); window.print() }
  const save = () => {
    if (!ready()) return
    log('RECORD_DOWNLOADED', `record/${parts.join('+')}`)
    // No name in the file name: other people can see a downloads folder.
    saveFile('health-record.json', 'application/fhir+json', JSON.stringify(fhirFile(data, appointments, access, parts), null, 2))
    toast(x.saved('health-record.json'))
  }
  const saveText = () => {
    if (!ready()) return
    log('RECORD_DOWNLOADED', `record/${parts.join('+')}`)
    saveFile('health-record.txt', 'text/plain;charset=utf-8', plainText({ data, access, parts, appointments, observations: results.observations, practice, t }))
    toast(x.saved('health-record.txt'))
  }
  return (
    <div className="summary">
      <a className="back no-print" href={link('record')}>{x.back}</a>
      <p className="print-only">{practice.name} · {practice.phone}</p>
      <div className="no-print"><PageHead stop="take" title={x.downloadH} lead={x.downloadLead} /></div>
      <p className="print-only print-title">{x.printTitle}</p>
      <TermScope><div className="card form no-print">
        <PartPicker value={parts} onChange={p => { setParts(p); setError('') }} error={error} />
        <p className="note"><strong>{x.warnH}</strong> {x.warn}</p>
        <div className="take-ways">
          <div><button className="btn primary" aria-describedby="print-hint" onClick={print}>{x.print}</button><p id="print-hint" className="muted small"><Terms text={x.printHint} /></p><LargePrint /></div>
          <div><button className="btn ghost" aria-describedby="text-hint" onClick={saveText}>{x.text}</button><p id="text-hint" className="muted small"><Terms text={x.textHint} /></p></div>
          <div><button className="btn ghost" aria-describedby="file-hint" onClick={save}>{x.file}</button><p id="file-hint" className="muted small"><Terms text={x.fileHint} /></p></div>
        </div>
      </div></TermScope>
      <Card title={x.preview}>{parts.length ? <RecordParts parts={parts} /> : <p className="muted">{x.pickOne}</p>}</Card>
      <p className="print-only small">{t.summary.demo}</p>
    </div>
  )
}

/** #record/share: simulated share codes for another doctor. */
export function ShareRecord() {
  const { access, log, toast, shares, setShares } = usePortal()
  const { t } = useT()
  const x = t.take
  const [to, setTo] = useState('')
  const [parts, setParts] = useState<Part[]>(() => partsFor(access))
  const [hours, setHours] = useState<number>(SHARE_HOURS[1])
  const [errors, setErrors] = useState<{ to?: string; parts?: string }>({})
  const [fresh, setFresh] = useState('')
  const who = useRef<HTMLInputElement>(null)

  // A new code takes focus, so it's read out and is where the next steps are.
  useEffect(() => { if (fresh) document.querySelector<HTMLElement>(`[data-item="${fresh}"]`)?.focus() }, [fresh])

  const make = (e: FormEvent) => {
    e.preventDefault()
    const name = cleanText(to, 60).trim()
    const bad = { to: name ? undefined : x.needWho, parts: parts.length ? undefined : x.pickOne }
    setErrors(bad)
    if (bad.to) { who.current?.focus(); return }
    if (bad.parts) { focusParts(); return }
    const id = `share-${Date.now()}`
    setShares(list => [{ id, code: shareCode(), to: name, parts, ends: new Date(DEMO_NOW.getTime() + hours * 3_600_000).toISOString(), opened: false }, ...list])
    log('SHARE_CREATED', `record/${parts.join('+')}`)
    setTo(''); setFresh(id)
  }

  return (
    <div className="summary">
      <a className="back" href={link('record')}>{x.back}</a>
      <PageHead title={x.shareH} lead={x.shareLead} />
      <p className="note"><strong>{x.simulated}</strong> {x.simulatedShare}</p>
      <form className="card form" noValidate onSubmit={make}>
        <label>{x.who}
          <input ref={who} name="share-to" required maxLength={60} autoComplete="off" value={to} aria-invalid={errors.to ? true : undefined} aria-describedby={`who-hint${errors.to ? ' who-error' : ''}`} onChange={e => { setTo(e.target.value); setErrors(v => ({ ...v, to: undefined })) }} />
          <span id="who-hint" className="muted small">{x.whoHint}</span>
        </label>
        {errors.to && <p id="who-error" className="error" role="alert">{errors.to}</p>}
        <PartPicker value={parts} onChange={p => { setParts(p); setErrors(v => ({ ...v, parts: undefined })) }} error={errors.parts ?? ''} />
        <fieldset>
          <legend>{x.howLong}</legend>
          <div className="seg">{SHARE_HOURS.map(h => <label key={h} className="seg-opt"><input type="radio" name="share-hours" value={h} checked={hours === h} onChange={() => setHours(h)} /><span>{x.hours[h]}</span></label>)}</div>
        </fieldset>
        <button className="btn primary">{x.make}</button>
      </form>
      <Card title={x.yours}>
        {shares.length ? <ul className="shares">{shares.map(s => <ShareItem key={s.id} s={s} onToast={toast} />)}</ul> : <p className="muted">{x.none}</p>}
      </Card>
    </div>
  )
}

function ShareItem({ s, onToast }: { s: Share; onToast: (text: string) => void }) {
  const { setShares, log, recordId } = usePortal()
  const { t } = useT()
  const x = t.take
  const [open, setOpen] = useState(false)
  const set = (v: Partial<Share>) => setShares(list => list.map(i => (i.id === s.id ? { ...i, ...v } : i)))
  const title = () => document.querySelector<HTMLElement>(`[data-item="${s.id}"]`)?.focus()
  const end = (over: 'stopped' | 'expired') => {
    setOpen(false); set({ over }); log(over === 'stopped' ? 'SHARE_STOPPED' : 'SHARE_EXPIRED', 'record')
    title(); onToast(x.over[over])
  }
  const look = () => {
    // The other person's look goes in the log as theirs, not as the account holder's.
    if (!s.opened) { set({ opened: true }); audit.record('share-code', 'SHARE_OPENED', `Patient/${recordId}/record/${s.parts.join('+')}`) }
    setOpen(o => !o)
  }
  const copy = async () => { try { await navigator.clipboard.writeText(s.code); onToast(x.copied) } catch { onToast(x.notCopied) } }
  return (
    <li>
      <div className="row between"><h3 data-item={s.id} tabIndex={-1}>{x.for(s.to)}</h3><Badge tone={s.over ? 'neutral' : 'good'}>{s.over ? x.over[s.over] : x.active}</Badge></div>
      {!s.over && <p className="share-code"><span className="muted small">{x.code}</span> <span className="mono" aria-hidden="true">{s.code}</span><span className="sr">{s.code.replace('-', '').split('').join(' ')}</span></p>}
      <p className="small">{x.includes(s.parts.map(p => x.parts[p]).join(', '))}{!s.over && <> {x.ends(fmtDay(s.ends), fmtTime(s.ends))}</>}</p>
      {s.opened && <p className="muted small">{x.wasOpened}</p>}
      {!s.over && (
        <div className="row">
          <button className="btn ghost sm" onClick={copy}>{x.copy}<span className="sr">: {s.to}</span></button>
          <button className="btn ghost sm" aria-expanded={open} aria-controls={`${s.id}-view`} onClick={look}>{open ? x.hideView : x.view}<span className="sr">: {s.to}</span></button>
          <button className="btn ghost sm" onClick={() => end('stopped')}>{x.stop}<span className="sr">: {s.to}</span></button>
          <button className="btn ghost sm" onClick={() => end('expired')}>{x.skip}<span className="sr">: {s.to}</span></button>
        </div>
      )}
      <div id={`${s.id}-view`}><Reveal>{open && !s.over && <div className="share-view"><p className="muted small">{x.viewNote}</p><RecordParts parts={s.parts} /></div>}</Reveal></div>
    </li>
  )
}
