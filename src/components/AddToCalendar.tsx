import { useId, useState } from 'react'
import type { Appointment } from '../data/patient'
import { useT } from '../i18n'
import { fmtDay, fmtTime } from '../lib'
import { usePortal } from '../store'
import { calendarFile, googleCalendarLink, saveFile } from '../visits'
import { Reveal } from './Reveal'

/**
 * Puts a visit on the person's own calendar: a link that opens Google Calendar
 * with it filled in, or a file every other calendar app can open. Both say only
 * "Appointment", the time and any street address.
 */
export function AddToCalendar({ visit, recordId, label }: { visit: Appointment; /** Whose visit it is, when it isn't the open record. */ recordId?: string; label?: string }) {
  const { log, toast } = usePortal()
  const { t, td } = useT()
  const x = t.visit, id = useId()
  const [open, setOpen] = useState(false)
  const which = `: ${td(visit.type)}, ${fmtDay(visit.start)}`
  const save = () => {
    saveFile('appointment.ics', 'text/calendar', calendarFile(visit, x.calendarTitle))
    log('CALENDAR_SAVED', `appointment/${visit.id}`, recordId)
    toast(x.calendarSaved)
  }
  return (
    <div className={open ? 'add-cal open' : 'add-cal'}>
      <button type="button" className="btn ghost sm" data-quick="calendar" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>{label ?? x.calendar}<span className="sr">{which}</span></button>
      <div id={id}><Reveal>{open && (
        <div className="cal-panel">
          <p><strong>{fmtDay(visit.start)}, {fmtTime(visit.start)}</strong></p>
          <ul role="list">
            <li><a className="btn ghost sm" href={googleCalendarLink(visit, x.calendarTitle)} target="_blank" rel="noopener noreferrer" onClick={() => log('CALENDAR_OPENED', `appointment/${visit.id}/google`, recordId)}>{x.calGoogle}<span className="sr">{which} {t.guide.newTab}</span></a></li>
            <li><button type="button" className="btn ghost sm" onClick={save}>{x.calFile}<span className="sr">{which}</span></button></li>
          </ul>
          <p className="muted small">{x.calPrivate}</p>
        </div>
      )}</Reveal></div>
    </div>
  )
}
