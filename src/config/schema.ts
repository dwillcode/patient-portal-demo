/**
 * The settings a practice can change, and the rules they must pass. The
 * patient portal and the admin app both use this file, so they can't disagree.
 *
 * Safety features have no setting here on purpose: the 911 and AI notices,
 * sign-in, automatic sign-out, the activity log and secure messages.
 *
 * No imports from the portal: the admin app must never carry patient records.
 */
import { cleanText } from '../security/clean'

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
export type Day = (typeof DAYS)[number]
export interface Hours { open: string; close: string }

/** Colour sets live in styles.css as `data-palette`. contrast.test.ts checks every one. */
export const PALETTES = ['teal', 'blue', 'plum', 'slate'] as const
export type Palette = (typeof PALETTES)[number]

export const FEATURES = ['billing', 'payments', 'booking', 'waitlist', 'checkIn', 'visitPrep', 'helper', 'sharing', 'video', 'outside', 'readings', 'spanish'] as const
export type Feature = (typeof FEATURES)[number]

export interface PortalConfig {
  schema: 1
  practice: { name: string; phone: string; text: string; hours: Record<Day, Hours | null>; palette: Palette }
  features: Record<Feature, boolean>
  /** Dates are inclusive, as YYYY-MM-DD on the reader's device. */
  notice: { on: boolean; en: string; es: string; from: string; to: string }
}

const weekday: Hours = { open: '08:00', close: '18:00' }
export const DEFAULT_CONFIG: PortalConfig = {
  schema: 1,
  practice: {
    name: 'Oakridge Family Medicine', phone: '(555) 010-4400', text: '(555) 010-4401',
    hours: { mon: weekday, tue: weekday, wed: weekday, thu: weekday, fri: weekday, sat: null, sun: null },
    palette: 'teal',
  },
  features: { billing: true, payments: true, booking: true, waitlist: true, checkIn: true, visitPrep: true, helper: true, sharing: true, video: true, outside: true, readings: true, spanish: true },
  notice: { on: false, en: '', es: '', from: '', to: '' },
}

export const MAX_NAME = 60
export const MAX_NOTICE = 200

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown, max: number) => (typeof v === 'string' ? cleanText(v, max) : null)

/**
 * Rebuilds settings from anything, keeping only known fields of the right
 * type. Null if the shape is wrong. Values can still break the rules below:
 * a half-typed phone number is a valid draft.
 */
export function shape(raw: unknown): PortalConfig | null {
  if (!isObj(raw) || raw.schema !== 1 || !isObj(raw.practice) || !isObj(raw.features) || !isObj(raw.notice)) return null
  const p = raw.practice, f = raw.features, n = raw.notice
  if (!isObj(p.hours) || !PALETTES.includes(p.palette as Palette) || typeof n.on !== 'boolean') return null
  const hours = {} as Record<Day, Hours | null>
  for (const d of DAYS) {
    const h = p.hours[d]
    if (h === null) { hours[d] = null; continue }
    if (!isObj(h)) return null
    const open = str(h.open, 5), close = str(h.close, 5)
    if (open === null || close === null) return null
    hours[d] = { open, close }
  }
  const features = {} as Record<Feature, boolean>
  // Settings saved before a feature existed don't mention it: it starts on.
  for (const k of FEATURES) { if (!(k in f)) { features[k] = true; continue } if (typeof f[k] !== 'boolean') return null; features[k] = f[k] as boolean }
  const [name, phone, text] = [str(p.name, MAX_NAME), str(p.phone, 30), str(p.text, 30)]
  const [en, es, from, to] = [str(n.en, MAX_NOTICE), str(n.es, MAX_NOTICE), str(n.from, 10), str(n.to, 10)]
  if (name === null || phone === null || text === null || en === null || es === null || from === null || to === null) return null
  return { schema: 1, practice: { name, phone, text, hours, palette: p.palette as Palette }, features, notice: { on: n.on, en, es, from, to } }
}

const one = (s: string) => s.replace(/\s+/g, ' ').trim()
/** "555.010.4400" becomes "(555) 010-4400". Anything without exactly ten digits is left for `check` to refuse. */
export function tidyPhone(s: string): string {
  const d = s.replace(/\D/g, '')
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : one(s)
}
export function tidy(c: PortalConfig): PortalConfig {
  return {
    ...c,
    practice: { ...c.practice, name: one(c.practice.name), phone: tidyPhone(c.practice.phone), text: tidyPhone(c.practice.text) },
    notice: { ...c.notice, en: one(c.notice.en), es: one(c.notice.es) },
  }
}

export interface Problem { field: string; section: 'practice' | 'notices'; text: string }
const PHONE = /^\(\d{3}\) \d{3}-\d{4}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s)
export const DAY_NAMES: Record<Day, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' }

/** Every rule the settings break, in the admin app's words. */
export function check(raw: PortalConfig): Problem[] {
  const { practice: p, features: f, notice: n } = tidy(raw)
  const out: Problem[] = []
  const add = (section: Problem['section'], field: string, text: string) => out.push({ section, field, text })
  if (p.name.length < 3) add('practice', 'name', 'Enter the practice name, at least 3 characters.')
  if (!PHONE.test(p.phone)) add('practice', 'phone', 'Enter a main phone number with 10 digits. Patients always need a number to call.')
  if (!PHONE.test(p.text)) add('practice', 'text', 'Enter a text number with 10 digits.')
  for (const d of DAYS) {
    const h = p.hours[d]
    if (h && (!TIME.test(h.open) || !TIME.test(h.close) || h.open >= h.close)) add('practice', `hours-${d}`, `${DAY_NAMES[d]}: closing time must be after opening time.`)
  }
  if (DAYS.every(d => !p.hours[d])) add('practice', 'hours', 'Choose at least one day when phones are answered.')
  if (n.on) {
    if (n.en.length < 3) add('notices', 'en', 'Enter the notice in English, at least 3 characters.')
    if (f.spanish && n.es.length < 3) add('notices', 'es', 'Enter the notice in Spanish too, because Spanish is on.')
    if (!isDate(n.from)) add('notices', 'from', 'Choose the first day to show the notice.')
    if (!isDate(n.to)) add('notices', 'to', 'Choose the last day to show the notice.')
    else if (isDate(n.from) && n.to < n.from) add('notices', 'to', 'The last day must be the same as or after the first day.')
  }
  return out
}

/** Settings fit for patients, or null if anything at all is wrong. */
export function parseConfig(raw: unknown): PortalConfig | null {
  const c = shape(raw)
  if (!c) return null
  const t = tidy(c)
  return check(t).length ? null : t
}
export const sameConfig = (a: PortalConfig, b: PortalConfig) => JSON.stringify(shape(tidy(a))) === JSON.stringify(shape(tidy(b)))

/** Today on this device, as YYYY-MM-DD. */
export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
export const noticeShows = (n: PortalConfig['notice'], day = today()) => n.on && n.from <= day && day <= n.to
