import { wholeCare } from '../choices'
import { PlaceInfo } from '../components/Place'
import { ProviderName, ProviderPhoto } from '../components/Provider'
import { placeFor } from '../data/places'
import { Terms } from '../components/Terms'
import { Reveal } from '../components/Reveal'
import { ErrorLinks, FieldError } from '../components/ErrorLinks'
import { isShared, openers } from '../kept'
import { NameIn } from '../components/PersonLink'
import { useFormFocus } from '../formFocus'
import { useId, useState, type FormEvent } from 'react'
import { link, routeItem, useFocusItem } from '../nav'
import { openSlots, providers, type Accommodations, type Appointment } from '../data/patient'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { Badge, Card, Empty, PageHead } from '../components/ui'
import { fmtDateTime, fmtDay, fmtTime } from '../lib'
import { cleanText } from '../security/sanitize'
import { testName } from '../fhir/explain'
import { canPrepare } from '../assistant/simulated'
import { VisitPrep } from './VisitPrep'
import { InterpreterStatus, NeedsFields } from '../components/Needs'
import { ReachPractice } from '../components/Reach'
import { needsFor, needsList, sameNeeds, tidyNeeds } from '../needs'
import { CheckIn } from './CheckIn'
import { VideoVisit } from './VideoVisit'
import { VisitSummary } from './VisitSummary'
import { summaries } from '../data/summaries'
import { AddToCalendar } from '../components/AddToCalendar'
import { EarlierTime, focusVisit, MoveVisit, SlotPicker } from '../components/VisitActions'
import { canCheckIn, checkInOpens, takenTimes } from '../visits'

const visitTypes: Record<string, string[]> = {
  okafor: ['Follow-up visit', 'Results follow-up', 'Sick visit', 'Medication review'],
  park: ['Endocrinology follow-up', 'Results follow-up'],
  shah: ['Well-child visit', 'Sick visit', 'Results follow-up', 'Sports physical'],
}

export interface BookPreset { providerId: string; type: string; reason: string; resultIds: string[]; title: string }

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
  if (pastVisit && summary && wholeCare(access)) return <VisitSummary visit={pastVisit} summary={summary} />
  if (video && wholeCare(access)) return <VideoVisit visit={video} />
  if (arriving && wholeCare(access)) return <CheckIn visit={arriving} />
  return visit && wholeCare(access) ? <VisitPrep visit={visit} /> : <Visits />
}

function Visits() {
  const { appointments, setAppointments, log, toast, results, who, access, data, checkIns, allAppointments, canSee, savedNeeds, persona } = usePortal()
  const { t, td } = useT()
  const x = t.appts, v = t.visit
  const { features } = useConfig()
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
  // #appointments/<id> puts focus on that visit; #appointments/new opens the booking form, which takes focus itself.
  const [linked] = useState(() => { const id = routeItem(); return appointments.some(a => a.id === id) ? id : '' })
  useFocusItem(linked, !!linked)

  // The form goes away, so focus moves to the new visit, or back to the button that opened it.
  const closeBooking = (id?: string) => {
    setBooking(false)
    if (id) focusVisit(id)
    else window.setTimeout(() => document.querySelector<HTMLElement>('[data-book]')?.focus(), 0)
  }

  const cancel = (a: Appointment) => {
    setAppointments(list => list.map(y => (y.id === a.id ? { ...y, status: 'Cancelled', act: { what: 'cancelled', by: persona.user.name } } : y)))
    log('APPOINTMENT_CANCELLED', `appointment/${a.id}`)
    setConfirmId('')
    toast(x.cancelled(who, td(a.type), fmtDay(a.start)))
  }

  return (
    <>
      <PageHead
        title={x.title}
        lead={<NameIn text={features.booking ? x.lead(who) : x.leadNoBooking(who)} />}
        action={features.booking && !booking && <button className="btn primary" data-book onClick={() => setBooking(true)}>{x.book}</button>}
      />
      {!features.booking && <div className="note no-booking"><p>{x.bookingOff} {t.needs.toBook}</p><ReachPractice providerId={data.patient.pcpId} about={x.book} /></div>}
      <Reveal>{booking && <BookForm provider={bookWith} onDone={closeBooking} taken={takenTimes(allAppointments)} />}</Reveal>

      <Card title={x.comingUp}>
        {upcoming.length ? (
          <ul className="appts">
            {upcoming.map(a => {
              const need = needsFor(a, savedNeeds), acc = needsList(need, t)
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
                    <VisitAct visit={a} />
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
                  </div>
                  <div className="appt-wide"><AddToCalendar visit={a} /></div>
                  <Reveal className="appt-wide">{moveId === a.id && <MoveVisit visit={a} onDone={() => setMoveId('')} />}</Reveal>
                  {features.booking && features.waitlist && moveId !== a.id && <EarlierTime visit={a} />}
                  <div className="appt-wide"><InterpreterStatus visit={a} needs={need} /></div>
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
              <span className="prov"><ProviderPhoto id={a.providerId} size={40} /><span><strong data-item={a.id} tabIndex={-1}><Terms text={td(a.type)} /></strong><NameIn text={x.withDoc(doc(a.providerId))} /><br /><span className="muted">{fmtDateTime(a.start)}</span>{a.status === 'Completed' && <PastSummary visit={a} />}{a.status === 'Cancelled' && a.act && <><br /><VisitAct visit={a} /></>}</span></span>
              <Badge tone={a.status === 'Cancelled' ? 'bad' : 'neutral'}>{x.status[a.status]}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}

/** On a record more than one person can open: who booked, moved or cancelled this visit. */
function VisitAct({ visit: { act } }: { visit: Appointment }) {
  const { recordId, persona } = usePortal()
  const { t } = useT()
  if (!act || !isShared(recordId)) return null
  return <span className="muted small" data-act>{act.by === persona.user.name ? t.parents.did[act.what].you : <NameIn text={t.parents.did[act.what].by(act.by)} />}</span>
}

/** The way into a past visit's summary, or why there isn't one. */
function PastSummary({ visit }: { visit: Appointment }) {
  const { access, data } = usePortal()
  const { t, td } = useT()
  const x = t.summary, s = summaries[visit.id]
  if (!wholeCare(access)) return <><br /><span className="muted small"><NameIn text={access.hidden ? t.choices.needsAll(data.patient.preferred) : x.hidden(data.patient.preferred)} /></span></>
  if (!s) return <><br /><span className="muted small">{x.notYet}</span></>
  return <><br /><a className="summary-link" href={link('appointments', `summary-${visit.id}`)}>{x.see}<span className="sr">: {td(visit.type)}, {fmtDay(visit.start)}</span></a></>
}

export function BookForm({ onDone, taken, preset, provider }: { onDone: (bookedId?: string) => void; taken: string[]; preset?: BookPreset; provider?: string }) {
  const { setAppointments, log, toast, data, savedNeeds, persona, self, recordId } = usePortal()
  const { t, td } = useT()
  const x = t.appts, ac = t.accommodations
  const form = useFormFocus(), head = useId()
  const first = preset?.providerId ?? provider ?? data.patient.pcpId
  const [providerId, setProviderId] = useState(first)
  const [type, setType] = useState(preset?.type ?? visitTypes[first][0])
  const [slot, setSlot] = useState('')
  const [mode, setMode] = useState<Appointment['mode']>('In person')
  const [reason, setReason] = useState(preset?.reason ?? '')
  const [acc, setAcc] = useState<Accommodations>(savedNeeds)
  const [attempt, setAttempt] = useState(0)
  const noTime = attempt > 0 && !slot
  const slots = (openSlots[providerId] ?? []).filter(s => !taken.includes(s))

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!slot) { setAttempt(n => n + 1); return }
    const id = `a${Date.now()}`
    const accommodations = tidyNeeds({ ...acc, other: cleanText(acc.other ?? '', 140) }, mode)
    setAppointments(list => [...list, {
      id, providerId, type, start: slot, minutes: 30, mode, status: 'Upcoming',
      location: mode === 'Video visit' ? 'Video link opens 15 minutes before' : providers.find(p => p.id === providerId)?.place ?? '',
      note: cleanText(reason, 280) || undefined, noteBy: persona.user.name, act: { what: 'booked', by: persona.user.name },
      resultIds: preset?.resultIds,
      // Left as saved, the visit keeps following the saved needs. Changed, it keeps its own.
      accommodations: sameNeeds(accommodations, tidyNeeds(savedNeeds, mode)) ? undefined : accommodations,
    }])
    log('APPOINTMENT_BOOKED', `appointment/${id}`)
    toast(x.booked(td(type), fmtDay(slot), fmtTime(slot)))
    onDone(id)
  }

  return (
    <form ref={form} className="card form" aria-labelledby={`${head} ${head}-for`} onSubmit={submit} noValidate>
      <div className="card-head"><h2 id={head} data-item={preset ? undefined : /^new-/.test(routeItem()) ? routeItem() : 'new'} tabIndex={-1}>{preset?.title ?? x.book}</h2><span id={`${head}-for`} className="muted small"><NameIn text={x.forName(data.patient.name)} /></span></div>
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
      <fieldset aria-describedby={noTime ? 'slot-error' : undefined}>
        <legend>{x.times}</legend>
        <FieldError field="slot" text={noTime ? x.pickTime : undefined} />
        <SlotPicker slots={slots} value={slot} onChange={setSlot} />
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
        <p className="muted small">{Object.keys(savedNeeds).length ? t.needs.filled : ac.hint}</p>
        <NeedsFields value={acc} video={mode === 'Video visit'} contact onChange={setAcc} />
      </fieldset>
      <label>{x.reason} <span className="muted">{x.reasonHint}</span>
        <textarea name="reason" rows={2} maxLength={280} value={reason} aria-describedby="reason-readers" onChange={e => setReason(e.target.value)} />
      </label>
      {self && openers(recordId).some(o => o.access.level === 'limited') && <p id="reason-readers" className="muted small">{t.parents.teenReason}</p>}
      <ErrorLinks title={t.msgs.fix} errors={noTime ? [['slot', x.pickTime]] : []} attempt={attempt} />
      <div className="row">
        <button className="btn primary">{x.bookBtn}</button>
        <button type="button" className="btn ghost" onClick={() => onDone()}>{x.cancel}</button>
      </div>
    </form>
  )
}
