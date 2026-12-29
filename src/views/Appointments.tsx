import { wholeCare } from '../choices'
import { PlaceInfo } from '../components/Place'
import { ProviderName, ProviderPhoto } from '../components/Provider'
import { placeFor } from '../data/places'
import { Terms } from '../components/Terms'
import { Reveal } from '../components/Reveal'
import { NameIn } from '../components/PersonLink'
import { useState, type FormEvent } from 'react'
import { link, routeItem, useFocusItem } from '../nav'
import { openSlots, providers, type Accommodations, type Appointment } from '../data/patient'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT, type Dict } from '../i18n'
import { Badge, Card, Empty, PageHead } from '../components/ui'
import { fmtDateTime, fmtDay, fmtTime } from '../lib'
import { cleanText } from '../security/sanitize'
import { testName } from '../fhir/explain'
import { canPrepare } from '../assistant/simulated'
import { VisitPrep } from './VisitPrep'
import { CheckIn } from './CheckIn'
import { VideoVisit } from './VideoVisit'
import { VisitSummary } from './VisitSummary'
import { summaries } from '../data/summaries'
import { CalendarButton, EarlierTime, focusVisit, MoveVisit, SlotPicker } from '../components/VisitActions'
import { canCheckIn, checkInOpens, takenTimes } from '../visits'

const visitTypes: Record<string, string[]> = {
  okafor: ['Follow-up visit', 'Results follow-up', 'Sick visit', 'Medication review'],
  park: ['Endocrinology follow-up', 'Results follow-up'],
  shah: ['Well-child visit', 'Sick visit', 'Results follow-up', 'Sports physical'],
}

export interface BookPreset { providerId: string; type: string; reason: string; resultIds: string[]; title: string }

/** "ASL interpreter, Live captions, …" for the visit details. */
export function accommodationList(a: Accommodations | undefined, t: Dict): string[] {
  if (!a) return []
  const x = t.accommodations
  return [
    a.sign && `${x.sign}: ${x.signOpts[a.sign]}`,
    a.spoken && `${x.spoken}: ${x.spokenOpts[a.spoken] ?? a.spoken}`,
    a.captions && x.captionsShort,
    a.textOnly && x.textOnlyShort,
    a.other,
  ].filter((v): v is string => !!v)
}

/** The visits page, #appointments/prep-<visit> to get ready for one, #appointments/checkin-<visit> to check in, #appointments/video-<visit> for a simulated call, or #appointments/summary-<visit> to look back. None is offered on limited records: they could show private results, messages or medicines. */
export function Appointments() {
  const { appointments, access } = usePortal()
  const [id] = useState(() => /^prep-/.test(routeItem()) ? routeItem().slice(5) : '')
  const [inId] = useState(() => /^checkin-/.test(routeItem()) ? routeItem().slice(8) : '')
  const [backId] = useState(() => /^summary-/.test(routeItem()) ? routeItem().slice(8) : '')
  const [videoId] = useState(() => /^video-/.test(routeItem()) ? routeItem().slice(6) : '')
  const video = appointments.find(a => a.id === videoId && a.status === 'Upcoming' && a.mode === 'Video visit')
  const pastVisit = appointments.find(a => a.id === backId && a.status === 'Completed')
  const summary = pastVisit && summaries[pastVisit.id]
  const arriving = appointments.find(a => a.id === inId && canCheckIn(a))
  const visit = appointments.find(a => a.id === id && a.status === 'Upcoming' && canPrepare(a.id))
  if (pastVisit && summary && summary !== 'hidden' && wholeCare(access)) return <VisitSummary visit={pastVisit} summary={summary} />
  if (video && wholeCare(access)) return <VideoVisit visit={video} />
  if (arriving && wholeCare(access)) return <CheckIn visit={arriving} />
  return visit && wholeCare(access) ? <VisitPrep visit={visit} /> : <Visits />
}

function Visits() {
  const { appointments, setAppointments, log, toast, results, who, access, data, checkIns, allAppointments, canSee } = usePortal()
  const { t, td } = useT()
  const x = t.appts, v = t.visit
  const { features, practice } = useConfig()
  const resultNames = (ids: string[]) =>
    ids.map(id => { const r = results.observations.find(o => o.id === id); return r ? testName(r) : x.aTestResult }).join(', ')
  const [startNew] = useState(() => features.booking && /^new(-|$)/.test(routeItem()))
  // #appointments/new-<provider> opens the form with that provider chosen.
  const [bookWith] = useState(() => { const id = routeItem().replace(/^new-?/, ''); return openSlots[id] ? id : undefined })
  const [booking, setBooking] = useState(startNew)
  const [confirmId, setConfirmId] = useState('')
  const [moveId, setMoveId] = useState('')
  const upcoming = appointments.filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))
  const past = appointments.filter(a => a.status !== 'Upcoming').sort((a, b) => b.start.localeCompare(a.start))
  const doc = (id: string) => providers.find(p => p.id === id)?.name ?? ''
  // #appointments/<id> puts focus on that visit; #appointments/new opens the booking form.
  const [linked] = useState(() => { const id = routeItem(); return appointments.some(a => a.id === id) ? id : '' })
  useFocusItem(linked || (startNew ? routeItem() : ''), !!linked || startNew)

  const cancel = (a: Appointment) => {
    setAppointments(list => list.map(y => (y.id === a.id ? { ...y, status: 'Cancelled' } : y)))
    log('APPOINTMENT_CANCELLED', `appointment/${a.id}`)
    setConfirmId('')
    toast(x.cancelled(who, td(a.type), fmtDay(a.start)))
  }

  return (
    <>
      <PageHead
        title={x.title}
        lead={<NameIn text={features.booking ? x.lead(who) : x.leadNoBooking(who)} />}
        action={features.booking && !booking && <button className="btn primary" onClick={() => setBooking(true)}>{x.book}</button>}
      />
      {!features.booking && <p className="note no-booking">{x.bookingOff} <a href={`tel:${practice.phone.replace(/\D/g, '')}`}>{x.callToBook(practice.phone)}</a></p>}
      <Reveal>{booking && <BookForm provider={bookWith} onDone={() => setBooking(false)} taken={takenTimes(allAppointments)} />}</Reveal>

      <Card title={x.comingUp}>
        {upcoming.length ? (
          <ul className="appts">
            {upcoming.map(a => {
              const acc = accommodationList(a.accommodations, t)
              const place = a.mode === 'In person' ? placeFor(a.location) : undefined
              const due = features.checkIn && canCheckIn(a), arrived = checkIns[a.id]
              return (
                <li key={a.id} className="appt">
                  <div className="when"><strong>{fmtDay(a.start)}</strong><span>{fmtTime(a.start)} · {x.minutes(a.minutes)}</span></div>
                  <div className="what">
                    <strong data-item={a.id} tabIndex={-1}><Terms text={td(a.type)} /></strong>
                    <span className="appt-doc"><ProviderName id={a.providerId} /> <Badge tone={a.mode === 'Video visit' ? 'info' : 'neutral'}>{x.mode[a.mode]}</Badge>{arrived?.done && <Badge tone="good">{v.checkedIn}</Badge>}</span>
                    {!place && <span className="muted">{td(a.location)}</span>}
                    {a.resultIds?.length && canSee('results') ? <span className="muted small"><Terms text={x.followUpFor(resultNames(a.resultIds))} /></span> : null}
                    {acc.length > 0 && <span className="acc"><strong>{t.accommodations.requested}</strong> <Terms text={acc.join(' · ')} /></span>}
                    {a.note && <span className="tip"><NameIn text={td(a.note)} /></span>}
                    {features.checkIn && !due && !arrived?.done && wholeCare(access) && <span className="muted small">{v.opens(fmtDay(checkInOpens(a).toISOString()))}</span>}
                    {due && !wholeCare(access) && <span className="muted small"><NameIn text={v.atDesk(data.patient.preferred)} /></span>}
                    {due && wholeCare(access) && !arrived?.done && <a className="btn primary sm checkin-link" href={link('appointments', `checkin-${a.id}`)}>{arrived ? v.finish : v.checkIn}<span className="sr">: {td(a.type)}, {fmtDay(a.start)}</span></a>}
                    {features.video && a.mode === 'Video visit' && wholeCare(access) && <a className="btn ghost sm video-link" href={link('appointments', `video-${a.id}`)}>{t.video.tryIt}<span className="sr">: {td(a.type)}, {fmtDay(a.start)}</span></a>}
                    {features.visitPrep && wholeCare(access) && canPrepare(a.id) && <a className="btn ghost sm prep-link" href={link('appointments', `prep-${a.id}`)}>{t.prep.cta}</a>}
                  </div>
                  <div className="act">
                    {confirmId === a.id ? (
                      <div className="confirm" role="group" aria-label={x.confirmAria}>
                        <span>{x.cancelQ}</span>
                        <button className="btn danger sm" onClick={() => cancel(a)}>{x.yesCancel}</button>
                        <button autoFocus className="btn ghost sm" onClick={() => { setConfirmId(''); focusVisit(a.id) }}>{x.keep}</button>
                      </div>
                    ) : (
                      <button className="btn ghost sm" onClick={() => { setMoveId(''); setConfirmId(a.id) }}>{x.cancel}<span className="sr">: {td(a.type)}, {fmtDay(a.start)}</span></button>
                    )}
                    {features.booking && <button className="btn ghost sm" aria-expanded={moveId === a.id} onClick={() => { setConfirmId(''); setMoveId(m => (m === a.id ? '' : a.id)) }}>{v.move}<span className="sr">: {td(a.type)}, {fmtDay(a.start)}</span></button>}
                    <CalendarButton visit={a} />
                  </div>
                  <Reveal className="appt-wide">{moveId === a.id && <MoveVisit visit={a} onDone={() => setMoveId('')} />}</Reveal>
                  {features.booking && features.waitlist && moveId !== a.id && <EarlierTime visit={a} />}
                  {place && <PlaceInfo place={place} />}
                </li>
              )
            })}
          </ul>
        ) : <Empty>{x.none}</Empty>}
      </Card>

      <Card title={x.past}>
        <ul className="list">
          {past.map(a => (
            <li key={a.id}>
              <span className="prov"><ProviderPhoto id={a.providerId} size={40} /><span><strong data-item={a.id} tabIndex={-1}><Terms text={td(a.type)} /></strong><NameIn text={x.withDoc(doc(a.providerId))} /><br /><span className="muted">{fmtDateTime(a.start)}</span>{a.status === 'Completed' && <PastSummary visit={a} />}</span></span>
              <Badge tone={a.status === 'Cancelled' ? 'bad' : 'neutral'}>{x.status[a.status]}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

/** The way into a past visit's summary, or why there isn't one. */
function PastSummary({ visit }: { visit: Appointment }) {
  const { access, data } = usePortal()
  const { t, td } = useT()
  const x = t.summary, s = summaries[visit.id]
  if (!wholeCare(access)) return <><br /><span className="muted small"><NameIn text={access.hidden ? t.choices.needsAll(data.patient.preferred) : x.hidden(data.patient.preferred)} /></span></>
  if (!s || s === 'hidden') return <><br /><span className="muted small">{x.notYet}</span></>
  return <><br /><a className="summary-link" href={link('appointments', `summary-${visit.id}`)}>{x.see}<span className="sr">: {td(visit.type)}, {fmtDay(visit.start)}</span></a></>
}

export function BookForm({ onDone, taken, preset, provider }: { onDone: () => void; taken: string[]; preset?: BookPreset; provider?: string }) {
  const { setAppointments, log, toast, data } = usePortal()
  const { t, td } = useT()
  const x = t.appts, ac = t.accommodations
  const first = preset?.providerId ?? provider ?? data.patient.pcpId
  const [providerId, setProviderId] = useState(first)
  const [type, setType] = useState(preset?.type ?? visitTypes[first][0])
  const [slot, setSlot] = useState('')
  const [mode, setMode] = useState<Appointment['mode']>('In person')
  const [reason, setReason] = useState(preset?.reason ?? '')
  const [acc, setAcc] = useState<Accommodations>({})
  const [error, setError] = useState('')
  const slots = (openSlots[providerId] ?? []).filter(s => !taken.includes(s))
  const set = <K extends keyof Accommodations>(k: K, v: Accommodations[K]) => setAcc(a => ({ ...a, [k]: v }))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!slot) { setError(x.pickTime); return }
    const id = `a${Date.now()}`
    const accommodations: Accommodations = {
      sign: acc.sign, spoken: acc.spoken, captions: mode === 'Video visit' ? acc.captions : undefined,
      textOnly: acc.textOnly, other: cleanText(acc.other ?? '', 140).trim() || undefined,
    }
    setAppointments(list => [...list, {
      id, providerId, type, start: slot, minutes: 30, mode, status: 'Upcoming',
      location: mode === 'Video visit' ? 'Video link opens 15 minutes before' : providers.find(p => p.id === providerId)?.place ?? '',
      note: cleanText(reason, 280) || undefined,
      resultIds: preset?.resultIds,
      accommodations: Object.values(accommodations).some(Boolean) ? accommodations : undefined,
    }])
    log('APPOINTMENT_BOOKED', `appointment/${id}`)
    toast(x.booked(td(type), fmtDay(slot), fmtTime(slot)))
    onDone()
  }

  return (
    <form className="card form" onSubmit={submit} noValidate>
      <div className="card-head"><h2 data-item={preset ? undefined : /^new-/.test(routeItem()) ? routeItem() : 'new'} tabIndex={-1}>{preset?.title ?? x.book}</h2><span className="muted small"><NameIn text={x.forName(data.patient.name)} /></span></div>
      <div className="fields">
        <label>{x.whoSee}
          <select value={providerId} onChange={e => { setProviderId(e.target.value); const next = visitTypes[e.target.value]; setType(v => (next.includes(v) ? v : next[0])); setSlot('') }}>
            {providers.filter(p => openSlots[p.id]).map(p => <option key={p.id} value={p.id}>{p.name} · {td(p.role)}</option>)}
          </select>
        </label>
        <label>{x.type}
          <select value={type} onChange={e => setType(e.target.value)}>
            {visitTypes[providerId].map(v => <option key={v} value={v}>{td(v)}</option>)}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>{x.times}</legend>
        <SlotPicker slots={slots} value={slot} onChange={s => { setSlot(s); setError('') }} />
      </fieldset>
      <fieldset>
        <legend>{x.how}</legend>
        <div className="seg">
          {(['In person', 'Video visit'] as const).map(m => (
            <label key={m} className="seg-opt"><input type="radio" name="mode" checked={mode === m} onChange={() => setMode(m)} /><span>{x.mode[m]}</span></label>
          ))}
        </div>
      </fieldset>
      <fieldset className="accommodations">
        <legend>{ac.title}</legend>
        <p className="muted small">{ac.hint}</p>
        <label className="checkline"><input type="checkbox" name="acc-sign" checked={!!acc.sign} onChange={e => set('sign', e.target.checked ? 'asl' : undefined)} /><span>{ac.sign}</span></label>
        <Reveal>{acc.sign && (
          <label className="sub">{ac.signWhich}
            <select value={acc.sign} onChange={e => set('sign', e.target.value as 'asl' | 'other')}>
              {Object.entries(ac.signOpts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        )}</Reveal>
        <label className="checkline"><input type="checkbox" name="acc-spoken" checked={!!acc.spoken} onChange={e => set('spoken', e.target.checked ? 'es' : undefined)} /><span>{ac.spoken}</span></label>
        <Reveal>{acc.spoken && (
          <label className="sub">{ac.spokenWhich}
            <select value={acc.spoken} onChange={e => set('spoken', e.target.value)}>
              {Object.entries(ac.spokenOpts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        )}</Reveal>
        <Reveal>{mode === 'Video visit' && (
          <label className="checkline"><input type="checkbox" name="acc-captions" checked={!!acc.captions} onChange={e => set('captions', e.target.checked)} /><span>{ac.captions}</span></label>
        )}</Reveal>
        <label className="checkline"><input type="checkbox" name="acc-text" checked={!!acc.textOnly} onChange={e => set('textOnly', e.target.checked)} /><span>{ac.textOnly}</span></label>
        <label>{ac.other} <span className="muted">{ac.otherHint}</span>
          <input name="acc-other" maxLength={140} value={acc.other ?? ''} onChange={e => set('other', e.target.value)} />
        </label>
      </fieldset>
      <label>{x.reason} <span className="muted">{x.reasonHint}</span>
        <textarea rows={2} maxLength={280} value={reason} onChange={e => setReason(e.target.value)} />
      </label>
      <Reveal>{error && <p className="error" role="alert">{error}</p>}</Reveal>
      <div className="row">
        <button className="btn primary">{x.bookBtn}</button>
        <button type="button" className="btn ghost" onClick={onDone}>{x.cancel}</button>
      </div>
    </form>
  )
}
