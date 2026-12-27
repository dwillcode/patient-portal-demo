import { useState, type FormEvent } from 'react'
import { openSlots, providers, type Appointment } from '../data/patient'
import { usePortal } from '../store'
import { Badge, Card, Empty, PageHead } from '../components/ui'
import { fmtDateTime, fmtDay, fmtTime } from '../lib'
import { cleanText } from '../security/sanitize'

const visitTypes: Record<string, string[]> = {
  okafor: ['Follow-up visit', 'Results follow-up', 'Sick visit', 'Medication review'],
  park: ['Endocrinology follow-up', 'Results follow-up'],
  shah: ['Well-child visit', 'Sick visit', 'Results follow-up', 'Sports physical'],
}

export interface BookPreset { providerId: string; type: string; reason: string; resultIds: string[]; title: string }

export function Appointments() {
  const { appointments, setAppointments, log, toast, results, self, data } = usePortal()
  const resultNames = (ids: string[]) =>
    ids.map(id => results.observations.find(r => r.id === id)?.name ?? 'a test result').join(', ')
  const [booking, setBooking] = useState(false)
  const [confirmId, setConfirmId] = useState('')
  const upcoming = appointments.filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))
  const past = appointments.filter(a => a.status !== 'Upcoming').sort((a, b) => b.start.localeCompare(a.start))
  const doc = (id: string) => providers.find(p => p.id === id)?.name ?? ''

  const cancel = (a: Appointment) => {
    setAppointments(list => list.map(x => (x.id === a.id ? { ...x, status: 'Cancelled' } : x)))
    log('APPOINTMENT_CANCELLED', `appointment/${a.id}`)
    setConfirmId('')
    toast(`Cancelled ${self ? 'your' : `${data.patient.preferred}'s`} ${a.type.toLowerCase()} on ${fmtDay(a.start)}.`)
  }

  return (
    <>
      <PageHead
        title="Appointments"
        lead={`Book, review or cancel ${self ? 'your' : `${data.patient.preferred}'s`} visits. Cancel at least 24 hours ahead to avoid a fee.`}
        action={!booking && <button className="btn primary" onClick={() => setBooking(true)}>Book a visit</button>}
      />
      {booking && <BookForm onDone={() => setBooking(false)} taken={appointments.map(a => a.start)} />}

      <Card title="Coming up">
        {upcoming.length ? (
          <ul className="appts">
            {upcoming.map(a => (
              <li key={a.id} className="appt">
                <div className="when"><strong>{fmtDay(a.start)}</strong><span>{fmtTime(a.start)} · {a.minutes} min</span></div>
                <div className="what">
                  <strong>{a.type}</strong>
                  <span>{doc(a.providerId)} · <Badge tone={a.mode === 'Video visit' ? 'info' : 'neutral'}>{a.mode}</Badge></span>
                  <span className="muted">{a.location}</span>
                  {a.resultIds?.length ? <span className="muted small">Follow-up for {resultNames(a.resultIds)}</span> : null}
                  {a.note && <span className="tip">{a.note}</span>}
                </div>
                <div className="act">
                  {confirmId === a.id ? (
                    <div className="confirm" role="group" aria-label="Confirm cancellation">
                      <span>Cancel this visit?</span>
                      <button className="btn danger sm" onClick={() => cancel(a)}>Yes, cancel</button>
                      <button className="btn ghost sm" onClick={() => setConfirmId('')}>Keep it</button>
                    </div>
                  ) : (
                    <button className="btn ghost sm" onClick={() => setConfirmId(a.id)}>Cancel</button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : <Empty>No visits booked.</Empty>}
      </Card>

      <Card title="Past visits">
        <ul className="list">
          {past.map(a => (
            <li key={a.id}>
              <span><strong>{a.type}</strong> with {doc(a.providerId)}<br /><span className="muted">{fmtDateTime(a.start)}</span></span>
              <Badge tone={a.status === 'Cancelled' ? 'bad' : 'neutral'}>{a.status}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

export function BookForm({ onDone, taken, preset }: { onDone: () => void; taken: string[]; preset?: BookPreset }) {
  const { setAppointments, log, toast, data } = usePortal()
  const first = preset?.providerId ?? data.patient.pcpId
  const [providerId, setProviderId] = useState(first)
  const [type, setType] = useState(preset?.type ?? visitTypes[first][0])
  const [slot, setSlot] = useState('')
  const [mode, setMode] = useState<Appointment['mode']>('In person')
  const [reason, setReason] = useState(preset?.reason ?? '')
  const [error, setError] = useState('')
  const slots = (openSlots[providerId] ?? []).filter(s => !taken.includes(s))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!slot) { setError('Pick a time to continue.'); return }
    const id = `a${Date.now()}`
    setAppointments(list => [...list, {
      id, providerId, type, start: slot, minutes: 30, mode, status: 'Upcoming',
      location: mode === 'Video visit' ? 'Video link opens 15 minutes before' : providerId === 'shah' ? 'Oakridge Pediatrics, suite 120' : 'Oakridge Family Medicine, suite 210',
      note: cleanText(reason, 280) || undefined,
      resultIds: preset?.resultIds,
    }])
    log('APPOINTMENT_BOOKED', `appointment/${id}`)
    toast(`Booked: ${type} on ${fmtDay(slot)} at ${fmtTime(slot)}.`)
    onDone()
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <div className="card-head"><h2>{preset?.title ?? 'Book a visit'}</h2><span className="muted small">For {data.patient.name}</span></div>
      <div className="fields">
        <label>Who would you like to see?
          <select value={providerId} onChange={e => { setProviderId(e.target.value); const next = visitTypes[e.target.value]; setType(t => (next.includes(t) ? t : next[0])); setSlot('') }}>
            {providers.filter(p => openSlots[p.id]).map(p => <option key={p.id} value={p.id}>{p.name} · {p.role}</option>)}
          </select>
        </label>
        <label>Type of visit
          <select value={type} onChange={e => setType(e.target.value)}>
            {visitTypes[providerId].map(t => <option key={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>Available times</legend>
        <div className="slots">
          {slots.map(s => (
            <label key={s} className="slot">
              <input type="radio" name="slot" value={s} checked={slot === s} onChange={() => { setSlot(s); setError('') }} />
              <span><strong>{fmtDay(s)}</strong>{fmtTime(s)}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>How would you like to meet?</legend>
        <div className="seg">
          {(['In person', 'Video visit'] as const).map(m => (
            <label key={m} className="seg-opt"><input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} /><span>{m}</span></label>
          ))}
        </div>
      </fieldset>
      <label>Reason for visit <span className="muted">(optional, 280 characters)</span>
        <textarea rows={2} maxLength={280} value={reason} onChange={e => setReason(e.target.value)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button className="btn primary">Book visit</button>
        <button type="button" className="btn ghost" onClick={onDone}>Cancel</button>
      </div>
    </form>
  )
}
