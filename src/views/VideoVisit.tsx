import { WithStop } from '../guide/Guide'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { urgent, type Urgent } from '../assistant/guard'
import { Avatar } from '../components/Avatar'
import { NameIn } from '../components/PersonLink'
import { ProviderName, ProviderPhoto, providerById } from '../components/Provider'
import { Terms, TermScope } from '../components/Terms'
import { PageHead } from '../components/ui'
import { UrgentNotice } from '../components/UrgentNotice'
import { InterpreterStatus } from '../components/Needs'
import { ReachPractice } from '../components/Reach'
import { useConfig } from '../config/live'
import type { Appointment } from '../data/patient'
import { useT } from '../i18n'
import { cx, fmtDay, fmtTime } from '../lib'
import { interpreterKey, needsFor, type Interpreter } from '../needs'
import { link } from '../nav'
import { cleanText } from '../security/clean'
import { usePortal } from '../store'

type Big = 'doctor' | Interpreter | 'same'
type Step = 'check' | 'wait' | 'call' | 'end'

/**
 * #appointments/video-<visit>: a simulated video visit. Still pictures and
 * written lines only: it never asks the browser for a camera or microphone,
 * and it contacts nothing.
 */
export function VideoVisit({ visit }: { visit: Appointment }) {
  const { persona, data, recordId, log, savedNeeds, confirmed, canSee } = usePortal()
  const { t, td } = useT()
  const { practice } = useConfig()
  const x = t.video
  const doctor = td(providerById(visit.providerId)!.name)
  const [step, setStep] = useState<Step>('check')
  const [ran, setRan] = useState(false)
  const [mic, setMic] = useState(true)
  const [cam, setCam] = useState(true)
  const [captions, setCaptions] = useState(true)
  const [large, setLarge] = useState(false)
  const needs = needsFor(visit, savedNeeds)
  const asked = (['sign', 'spoken'] as const).filter(k => needs[k])
  const here = asked.filter(k => confirmed.includes(interpreterKey(visit, k, needs)))
  const missing = asked.filter(k => !here.includes(k))
  // Someone who signs watches the interpreter most, so that picture starts out largest.
  const [chosen, setBig] = useState<Big | null>(null)
  const big: Big = chosen && (chosen === 'doctor' || chosen === 'same' || here.includes(chosen)) ? chosen : here.includes('sign') ? 'sign' : 'doctor'
  const sizeOf = (k: Big) => big === 'same' ? 130 : big === k ? 180 : 96
  const named = (k: Interpreter) => `${t.needs.people[k]} (${x.role[k]})`
  const me = persona.user.name.split(' ')[0]
  // Either parent can join, so the greeting names whoever did.
  const lines = x.lines[visit.id]?.map(l => l.replace('Alicia', me)) ?? x.anyLines(doctor, me)
  const [said, setSaid] = useState<{ me: boolean; text: string }[]>([])
  const [text, setText] = useState('')
  const [notice, setNotice] = useState<Urgent>(null)
  const spoken = said.filter(s => !s.me).length

  // Each step puts focus on its heading. The first is left to the page title.
  const opened = useRef(false)
  const head = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (opened.current) head.current?.focus(); opened.current = true }, [step])

  const join = () => { log('VIDEO_JOINED', `appointment/${visit.id}`); setSaid([{ me: false, text: lines[0] }]); setStep('call') }
  const leave = () => { log('VIDEO_LEFT', `appointment/${visit.id}`); setStep('end') }
  const send = (e: FormEvent) => {
    e.preventDefault()
    const s = cleanText(text, 300).trim()
    if (!s) return
    const kind = urgent(s)
    if (kind) { setNotice(kind); log('URGENT_NOTICE_SHOWN', `appointment/${visit.id}`) }
    setSaid(l => [...l, { me: true, text: s }])
    setText('')
  }
  const options = (
    <fieldset className="setting">
      <legend>{x.how}</legend>
      {([['mic', x.mic, mic, setMic], ['cam', x.cam, cam, setCam], ['captions', x.captions, captions, setCaptions], ['large', x.large, large, setLarge]] as const).map(([k, label, on, set]) => (
        <div key={k}><label className="switch"><input type="checkbox" role="switch" name={k} checked={on} onChange={e => set(e.target.checked)} /><span>{label}</span></label></div>
      ))}
    </fieldset>
  )
  return (
    <div className="summary video">
      <a className="back" href={link('appointments', visit.id)}>{t.summary.back}</a>
      <PageHead title={x.title} lead={<NameIn text={`${td(visit.type)}, ${fmtDay(visit.start)}, ${fmtTime(visit.start)}`} />} />
      <p className="note"><strong>{x.simulated}</strong> <Terms text={x.simulatedBody} /></p>
      <TermScope><section className="card">
        <WithStop id="captions"><h2 ref={head} tabIndex={-1}>{x.steps[step]}</h2></WithStop>
        {step === 'check' && <>
          <p><ProviderName id={visit.providerId} /></p>
          <p>{x.checkLead}</p>
          <button type="button" className="btn ghost" onClick={() => setRan(true)}>{x.run}</button>
          <div aria-live="polite">{ran && <ul className="list">{x.checks.map(c => <li key={c}><span>{c}</span><span className="badge good">{x.works}</span></li>)}</ul>}</div>
          {options}
          <InterpreterStatus visit={visit} needs={needs} />
          {!asked.length && canSee('choices') && <p><a href={link('choices', 'needs')}>{x.needOne}</a></p>}
          <p className="muted small">{x.noNeed(practice.phone)}</p>
          <button type="button" className="btn primary" onClick={() => setStep('wait')}>{x.toWait}</button>
        </>}
        {step === 'wait' && <>
          <p><NameIn text={x.waiting(doctor)} /></p>
          <p className="note"><strong>{t.msgs.first911}</strong> {x.worse}</p>
          <p className="muted small">{x.dropped(practice.phone)}</p>
          <div className="row"><button type="button" className="btn primary" onClick={join}>{x.letIn}</button><button type="button" className="btn ghost" onClick={() => setStep('check')}>{x.backToCheck}</button></div>
        </>}
        {step === 'call' && <>
          <div className={cx('stage', here.length > 0 && 'tiles')} data-big={here.length ? big : undefined} aria-hidden="true">
            {here.length ? <>
              <div className={cx('tile-who', big === 'doctor' && 'big')}><ProviderPhoto id={visit.providerId} size={sizeOf('doctor')} /><span>{doctor}</span></div>
              {here.map(k => <div key={k} className={cx('tile-who', big === k && 'big')}><svg viewBox="0 0 24 24" className="who-pic" width={sizeOf(k)} height={sizeOf(k)}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg><span>{t.needs.people[k]}<br />{x.role[k]}</span></div>)}
            </> : <ProviderPhoto id={visit.providerId} size={180} />}
            {cam && <span className="self-view"><Avatar recordId={persona.access[0].recordId} size={72} decorative /></span>}
          </div>
          <p className="muted small">{x.still} {cam ? x.camOn : x.camOff} {mic ? x.micOn : x.micOff}</p>
          {here.length > 0 && <>
            <p aria-live="polite"><NameIn text={x.onScreen([doctor, ...here.map(named)], big === 'same' ? '' : big === 'doctor' ? doctor : t.needs.people[big])} /></p>
            {here.includes('sign') && <p className="muted small">{x.noSigning}</p>}
            <fieldset className="setting">
              <legend>{x.largest}</legend>
              <div className="seg">
                {(['doctor', ...here, 'same'] as const).map(k => (
                  <label key={k} className="seg-opt"><input type="radio" name="largest" value={k} checked={big === k} onChange={() => setBig(k)} /><span>{k === 'doctor' ? doctor : k === 'same' ? x.same : x.role[k]}</span></label>
                ))}
              </div>
            </fieldset>
          </>}
          {missing.length > 0 && <div className="prep-note info" data-missing>
            {missing.map(k => <p key={k}><strong>{x.notHere(t.accommodations[k])}</strong></p>)}
            <p>{x.wait}</p>
            <ReachPractice providerId={visit.providerId} about={t.accommodations[missing[0]]} />
          </div>}
          <div className="row call-bar">
            <button type="button" className="btn ghost" aria-pressed={!mic} onClick={() => setMic(m => !m)}>{x.mute}</button>
            <button type="button" className="btn ghost" aria-pressed={!cam} onClick={() => setCam(c => !c)}>{x.hide}</button>
            <button type="button" className="btn ghost" aria-pressed={captions} onClick={() => setCaptions(c => !c)}>{x.captions}</button>
            <button type="button" className="btn ghost" aria-pressed={large} onClick={() => setLarge(c => !c)}>{x.large}</button>
            <button type="button" className="btn danger" onClick={leave}>{x.leave}</button>
          </div>
          {notice && <UrgentNotice kind={notice} body={notice === 'crisis' ? x.crisisBody : x.urgentBody} />}
          <h3 id="said">{x.captionsH}</h3>
          <ol className={cx('said', large && 'large')} aria-labelledby="said" aria-live="polite">
            {said.filter(s => s.me || captions).map((s, i) => <li key={i} className={s.me ? 'mine' : undefined}><strong><NameIn text={s.me ? persona.user.name : doctor} />:</strong> {s.me ? s.text : <NameIn text={s.text} />}</li>)}
          </ol>
          {!captions && <p className="muted small">{x.captionsOff}</p>}
          {spoken < lines.length
            ? <button type="button" className="btn primary" onClick={() => setSaid(l => [...l, { me: false, text: lines[spoken] }])}>{x.next}</button>
            : <p>{x.noMore}</p>}
          <form onSubmit={send} className="say"><label>{x.type}<input name="say" value={text} maxLength={300} autoComplete="off" onChange={e => setText(e.target.value)} /></label><button className="btn ghost">{x.send}</button></form>
        </>}
        {step === 'end' && <>
          <p>{x.ended}</p>
          <p className="muted small"><NameIn text={x.endedNote(data.patient.preferred)} recordId={recordId} /></p>
          <div className="row"><a className="btn primary" href={link('appointments', visit.id)}>{t.summary.back}</a><button type="button" className="btn ghost" onClick={() => { setSaid([]); setNotice(null); setStep('wait') }}>{x.rejoin}</button></div>
        </>}
      </section></TermScope>
    </div>
  )
}
