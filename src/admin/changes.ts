import { hoursText } from '../config/hours'
import { DAYS, DAY_NAMES, FEATURES, tidy, type Feature, type Palette, type PortalConfig } from '../config/schema'

export const PALETTE_NAMES: Record<Palette, string> = { teal: 'Teal', blue: 'Blue', plum: 'Plum', slate: 'Slate' }
export const FEATURE_INFO: Record<Feature, { name: string; off: string }> = {
  billing: { name: 'Billing', off: 'Hides the Billing page and every balance. Patients can still message the billing office.' },
  payments: { name: 'Paying online (simulated)', off: 'Patients still see bills and estimates, with your phone number to pay. Needs billing.' },
  booking: { name: 'Online booking', off: 'Patients see your phone number instead. They can still see and cancel visits.' },
  waitlist: { name: 'Requests for an earlier time', off: 'Hides the request on upcoming visits. Needs online booking.' },
  checkIn: { name: 'Online check-in', off: 'Patients check in at the front desk.' },
  helper: { name: 'Portal helper (simulated AI)', off: 'Hides the page that answers questions about using the portal.' },
  visitPrep: { name: 'Get ready for your visit (simulated AI)', off: 'Hides the button on upcoming visits.' },
  sharing: { name: 'Share codes (simulated)', off: 'Hides share codes. Patients can still print or download their record.' },
  video: { name: 'Video visits (simulated)', off: 'Hides the video call. Patients still see the visit and can call you.' },
  outside: { name: 'Records from other places (simulated)', off: 'Hides the connection to other hospitals.' },
  readings: { name: 'Home readings (simulated)', off: 'Hides blood pressure and blood sugar readings taken at home.' },
  spanish: { name: 'Spanish', off: 'The portal is in English only. Anyone reading in Spanish keeps it until they sign out.' },
}
export interface Change { label: string; before: string; after: string }

const day = (s: string) => (s ? new Date(`${s}T00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'not set')
const flat = (raw: PortalConfig): [string, string][] => {
  const { practice: p, features: f, notice: n } = tidy(raw)
  return [
    ['Practice name', p.name], ['Main phone', p.phone], ['Text number', p.text],
    ...DAYS.map((d): [string, string] => { const h = p.hours[d]; return [`${DAY_NAMES[d]} hours`, h ? hoursText({ mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null, [d]: h }, 'en').replace(`${DAY_NAMES[d]} `, '') : 'Closed'] }),
    ['Color set', PALETTE_NAMES[p.palette]],
    ...FEATURES.map((k): [string, string] => [FEATURE_INFO[k].name, f[k] ? 'On' : 'Off']),
    ['Notice', n.on ? 'On' : 'Off'], ['Notice in English', n.en || 'Empty'], ['Notice in Spanish', n.es || 'Empty'],
    ['Notice first day', day(n.from)], ['Notice last day', day(n.to)],
  ]
}
/** What differs between two sets of settings, in plain words. */
export function changes(before: PortalConfig, after: PortalConfig): Change[] {
  const a = flat(before), b = flat(after)
  return a.flatMap(([label, was], i) => (was === b[i][1] ? [] : [{ label, before: was, after: b[i][1] }]))
}
