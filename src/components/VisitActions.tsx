import { useEffect, useRef, useState } from 'react'
import { type Appointment } from '../data/patient'
import { useConfig } from '../config/live'
import { useFormFocus } from '../formFocus'
import { useT } from '../i18n'
import { fmtDay, fmtTime } from '../lib'
import { usePortal } from '../store'
import { earlierTime, otherTimes, takenTimes } from '../visits'
import { ErrorLinks, FieldError } from './ErrorLinks'
import { NameIn } from './PersonLink'
import { Reveal } from './Reveal'
import { providerById } from './Provider'

export function SlotPicker({ slots, value, onChange, name = 'slot' }: { slots: string[]; value: string; onChange: (s: string) => void; name?: string }) {
  return (
    <div className="slots">
      {slots.map(s => (
        <label key={s} className="slot">
          <input type="radio" name={name} value={s} checked={value === s} onChange={() => onChange(s)} />
          <span><strong>{fmtDay(s)}</strong>{fmtTime(s)}</span>
        </label>
      ))}
    </div>
  )
}

export const focusVisit = (id: string) => window.setTimeout(() => document.querySelector<HTMLElement>(`[data-item="${id}"]`)?.focus(), 0)

/** Swaps a visit's time in one step, so the old time is never lost before the new one is set. */
function useMove(visit: Appointment) {
  const { setAppointments, setWaitlist, log, toast, persona } = usePortal()
  const { t } = useT()
  return (start: string, how: 'APPOINTMENT_MOVED' | 'EARLIER_TIME_TAKEN') => {
    setAppointments(list => list.map(a => (a.id === visit.id ? { ...a, start, act: { what: 'moved', by: persona.user.name } } : a)))
    setWaitlist(w => ({ ...w, [visit.id]: undefined }))
    log(how, `appointment/${visit.id}`)
    toast(t.visit.moved(fmtDay(start), fmtTime(start)))
    focusVisit(visit.id)
  }
}

export function MoveVisit({ visit, onDone }: { visit: Appointment; onDone: () => void }) {
  const { allAppointments } = usePortal()
  const { practice } = useConfig()
  const { t } = useT()
  const x = t.visit
  const move = useMove(visit)
  const form = useFormFocus()
  const [slot, setSlot] = useState('')
  const [attempt, setAttempt] = useState(0)
  const noTime = attempt > 0 && !slot, name = `move-${visit.id}`
  const slots = otherTimes(visit, takenTimes(allAppointments))
  const back = () => { onDone(); focusVisit(visit.id) }
  return (
    <form ref={form} className="move" noValidate onSubmit={e => { e.preventDefault(); if (!slots.includes(slot)) { setAttempt(n => n + 1); return } move(slot, 'APPOINTMENT_MOVED'); onDone() }}>
      {slots.length ? <>
        <fieldset aria-describedby={noTime ? `${name}-error` : undefined}><legend>{x.moveH}</legend><FieldError field={name} text={noTime ? t.appts.pickTime : undefined} /><SlotPicker name={name} slots={slots} value={slot} onChange={setSlot} /></fieldset>
        <p className="muted small">{x.moveNote(fmtDay(visit.start), fmtTime(visit.start))}</p>
        <ErrorLinks title={t.msgs.fix} errors={noTime ? [[name, t.appts.pickTime]] : []} attempt={attempt} />
      </> : <p>{x.noTimes(practice.phone)}</p>}
      <div className="row">
        {slots.length > 0 && <button className="btn primary sm">{x.moveBtn}</button>}
        <button type="button" className="btn ghost sm" onClick={back}>{x.keepTime}</button>
      </div>
    </form>
  )
}

/** Asks for an earlier time. The offer is simulated: a button plays the part of the clinic. */
export function EarlierTime({ visit }: { visit: Appointment }) {
  const { waitlist, setWaitlist, allAppointments, log } = usePortal()
  const { t, td } = useT()
  const x = t.visit
  const move = useMove(visit)
  const slot = earlierTime(visit, takenTimes(allAppointments))
  const state = waitlist[visit.id]
  const set = (v?: 'waiting' | 'offered') => setWaitlist(w => ({ ...w, [visit.id]: v }))
  // The button someone pressed is replaced by a message, so focus moves to it and it's read out.
  const box = useRef<HTMLDivElement>(null), was = useRef(state)
  useEffect(() => { if (state && state !== was.current) box.current?.querySelector<HTMLElement>(`[data-state="${state}"]`)?.focus(); was.current = state }, [state])
  if (!slot) return null
  const leave = () => { set(); log('WAITLIST_LEFT', `appointment/${visit.id}`); focusVisit(visit.id) }
  return (
    <div className="earlier" ref={box}>
      {!state && <button className="btn ghost sm" onClick={() => { set('waiting'); log('WAITLIST_JOINED', `appointment/${visit.id}`) }}>{x.earlier}<span className="sr">: {td(visit.type)}, {fmtDay(visit.start)}</span></button>}
      <Reveal>{state === 'waiting' && (
        <div className="prep-note info">
          <p tabIndex={-1} data-state="waiting"><strong>{x.waitingH}</strong> {x.waiting}</p>
          <div className="row"><button className="btn ghost sm" onClick={() => set('offered')}>{x.playOffer}</button><button className="btn ghost sm" onClick={leave}>{x.leave}</button></div>
        </div>
      )}</Reveal>
      <Reveal>{state === 'offered' && (
        <div className="prep-note info">
          <p tabIndex={-1} data-state="offered"><strong>{x.offerH}</strong> <NameIn text={x.offer(fmtDay(slot), fmtTime(slot), td(providerById(visit.providerId)?.name))} /></p>
          <p>{x.offerNote(fmtDay(visit.start), fmtTime(visit.start))}</p>
          <div className="row"><button className="btn primary sm" onClick={() => move(slot, 'EARLIER_TIME_TAKEN')}>{x.take}</button><button className="btn ghost sm" onClick={leave}>{x.keepTime}</button></div>
          <p className="muted small">{x.simulatedOffer}</p>
        </div>
      )}</Reveal>
    </div>
  )
}
