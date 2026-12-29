import { useEffect, useRef } from 'react'
import type { Accommodations, Appointment } from '../data/patient'
import { useT } from '../i18n'
import { fmtDay } from '../lib'
import { interpreterKey, type Interpreter } from '../needs'
import { usePortal } from '../store'
import { ReachPractice } from './Reach'
import { Reveal } from './Reveal'

/** The questions about help at a visit, the same on Your choices and when booking. */
export function NeedsFields({ value: acc, onChange, video, contact }: { value: Accommodations; onChange: (next: Accommodations, key: keyof Accommodations) => void; video: boolean; contact?: boolean }) {
  const { t } = useT()
  const ac = t.accommodations
  const set = <K extends keyof Accommodations>(k: K, v: Accommodations[K]) => onChange({ ...acc, [k]: v }, k)
  return (
    <>
      <label className="checkline"><input type="checkbox" name="acc-sign" checked={!!acc.sign} onChange={e => set('sign', e.target.checked ? 'asl' : undefined)} /><span>{ac.sign}</span></label>
      <Reveal>{acc.sign && (
        <label className="sub">{ac.signWhich}
          <select name="acc-sign-which" value={acc.sign} onChange={e => set('sign', e.target.value as 'asl' | 'other')}>
            {Object.entries(ac.signOpts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      )}</Reveal>
      <label className="checkline"><input type="checkbox" name="acc-spoken" checked={!!acc.spoken} onChange={e => set('spoken', e.target.checked ? 'es' : undefined)} /><span>{ac.spoken}</span></label>
      <Reveal>{acc.spoken && (
        <label className="sub">{ac.spokenWhich}
          <select name="acc-spoken-which" value={acc.spoken} onChange={e => set('spoken', e.target.value)}>
            {Object.entries(ac.spokenOpts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      )}</Reveal>
      <Reveal>{video && (
        <label className="checkline"><input type="checkbox" name="acc-captions" checked={!!acc.captions} onChange={e => set('captions', e.target.checked)} /><span>{ac.captions}</span></label>
      )}</Reveal>
      <label className="checkline"><input type="checkbox" name="acc-print" checked={!!acc.largePrint} onChange={e => set('largePrint', e.target.checked)} /><span>{ac.largePrint}</span></label>
      {contact && <label className="checkline"><input type="checkbox" name="acc-text" checked={!!acc.textOnly} onChange={e => set('textOnly', e.target.checked)} /><span>{ac.textOnly}</span></label>}
      <label>{ac.other} <span className="muted">{ac.otherHint}</span>
        <input name="acc-other" maxLength={140} value={acc.other ?? ''} onChange={e => set('other', e.target.value)} />
      </label>
    </>
  )
}

/** Whether each interpreter a visit needs is confirmed, with one set of ways to ask about it. A button plays the part of the clinic. */
export function InterpreterStatus({ visit, needs }: { visit: Appointment; needs: Accommodations }) {
  const { confirmed, data } = usePortal()
  const { t, td } = useT()
  const kinds = (['sign', 'spoken'] as const).filter(k => needs[k])
  if (!kinds.length) return null
  const all = kinds.every(k => confirmed.includes(interpreterKey(visit, k, needs)))
  return (
    <div className={`prep-note ${all ? 'good' : 'info'} interpreter`}>
      {kinds.map(k => <One key={k} visit={visit} needs={needs} kind={k} />)}
      {!all && <><p>{t.needs.close}</p><ReachPractice providerId={data.patient.pcpId} about={`${td(visit.type)}, ${fmtDay(visit.start)}`} /></>}
    </div>
  )
}
function One({ visit, needs, kind }: { visit: Appointment; needs: Accommodations; kind: Interpreter }) {
  const { confirmed, confirmInterpreter, log } = usePortal()
  const { t, td } = useT()
  const x = t.needs
  const key = interpreterKey(visit, kind, needs)
  const yes = confirmed.includes(key)
  // The button someone pressed goes away, so focus moves to the answer and it's read out.
  const line = useRef<HTMLParagraphElement>(null), was = useRef(yes)
  useEffect(() => { if (yes && !was.current) line.current?.focus(); was.current = yes }, [yes])
  const what = t.accommodations[kind]
  return (
    <div data-interpreter={kind} data-confirmed={yes}>
      <p ref={line} tabIndex={-1}><strong>{yes ? x.confirmedH(what) : x.askedH(what)}</strong> {yes ? x.confirmed(x.people[kind]) : x.asked}</p>
      {!yes && <button type="button" className="btn ghost sm" onClick={() => { confirmInterpreter(key); log('INTERPRETER_CONFIRMED', `appointment/${visit.id}/${kind}`) }}>{x.play}<span className="sr">: {what}, {td(visit.type)}, {fmtDay(visit.start)}</span></button>}
    </div>
  )
}
