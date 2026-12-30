/** Rules for a visit before it happens: checking in, moving it, and the calendar file. */
import { openSlots, type Appointment } from './data/patient'
import { placeFor } from './data/places'
import { DEMO_NOW } from './lib'

/**
 * How many days ahead check-in opens. Portals often use about 7. The demo's
 * "today" is weeks before its visits, so it uses 30 to have something to show.
 */
export const CHECK_IN_DAYS = 30

const day = 86_400_000
export const checkInOpens = (a: Appointment) => new Date(new Date(a.start).getTime() - CHECK_IN_DAYS * day)
export const canCheckIn = (a: Appointment, now = DEMO_NOW) =>
  a.status === 'Upcoming' && now >= checkInOpens(a) && now < new Date(a.start)

/** Times someone on this account already holds. A cancelled visit gives its time back. */
export const takenTimes = (all: Record<string, Appointment[]>) =>
  Object.values(all).flat().filter(a => a.status === 'Upcoming').map(a => a.start)

/** Open times with the same provider. */
export const otherTimes = (a: Appointment, taken: string[]) => (openSlots[a.providerId] ?? []).filter(s => !taken.includes(s)).sort()
export const earlierTime = (a: Appointment, taken: string[]): string | undefined => otherTimes(a, taken).find(s => s < a.start)

/** What someone has filled in so far. In memory only, so it's gone at sign-out. */
export interface CheckInAnswers {
  step: number
  done: boolean
  contact: '' | 'ok' | 'change'; contactNote: string
  plan: '' | 'ok' | 'change'; planNote: string
  meds: Record<string, 'yes' | 'no' | 'unsure'>; otherMeds: string
  allergies: '' | 'ok' | 'change'; allergyNote: string
  hospital: '' | 'yes' | 'no'; sick: '' | 'yes' | 'no'; ride: '' | 'yes' | 'no'
  topic: string
  agree: boolean; sign: string
}
export const newCheckIn = (): CheckInAnswers => ({
  step: 0, done: false, contact: '', contactNote: '', plan: '', planNote: '', meds: {}, otherMeds: '',
  allergies: '', allergyNote: '', hospital: '', sick: '', ride: '', topic: '', agree: false, sign: '',
})

const esc = (s: string) => s.replace(/[\\;,]/g, c => `\\${c}`).replace(/\r?\n/g, '\\n')
const stamp = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`

/**
 * A calendar file (iCalendar, RFC 5545). Family, coworkers and apps can often
 * see a calendar, so it holds only a plain title, the time and the street
 * address: no patient, doctor, clinic or reason. Times have no zone, so they
 * show as the clinic's local time.
 */
export function calendarFile(a: Appointment, title: string, now = new Date()): string {
  const start = new Date(a.start), place = a.mode === 'In person' ? placeFor(a.location) : undefined
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Portal demo//EN', 'BEGIN:VEVENT',
    `UID:${a.id}-${stamp(start)}@portal-demo.example`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${stamp(start)}`, `DTEND:${stamp(new Date(start.getTime() + a.minutes * 60_000))}`,
    `SUMMARY:${esc(title)}`, ...(place ? [`LOCATION:${esc(`${place.street}, ${place.city}`)}`] : []),
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}

/**
 * A link that opens Google Calendar with the visit filled in, for the person to
 * save. It holds only what the calendar file does. The zone is the clinic's.
 */
export function googleCalendarLink(a: Appointment, title: string): string {
  const start = new Date(a.start), place = a.mode === 'In person' ? placeFor(a.location) : undefined
  return `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE', text: title, dates: `${stamp(start)}/${stamp(new Date(start.getTime() + a.minutes * 60_000))}`, ctz: 'America/New_York',
    ...(place && { location: `${place.street}, ${place.city}` }),
  })}`
}

/** Saves text as a file, on this device only. */
export function saveFile(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = document.createElement('a')
  a.href = url; a.download = name
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
