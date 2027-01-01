// @vitest-environment jsdom
/** Before a visit: online check-in, rescheduling, an earlier time, and the calendar file. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import axe from 'axe-core'
import { $, byText, chooseLanguage, click, go, mount, openRecord, setValue, signIn, until, wait, logDone } from './test-helpers'
import { audit } from './security/audit'
import { appointments } from './data/patient'
import { records } from './data/households'
import { calendarFile, googleCalendarLink, canCheckIn, CHECK_IN_DAYS, earlierTime, otherTimes } from './visits'
import { DEFAULT_CONFIG, parseConfig } from './config/schema'
import { PUBLISHED_KEY } from './config/live'

const [a1, a2] = appointments
const q = (s: string) => $().querySelector<HTMLElement>(s)
const card = (id: string) => q(`[data-item="${id}"]`)!.closest('li')!
const inCard = (id: string, text: string) => [...card(id).querySelectorAll('button, a')].find(b => b.textContent!.includes(text)) as HTMLElement | undefined
const pick = (name: string, v: string) => click(q(`input[name="${name}"][value="${v}"]`))
const next = () => act(async () => { q('.checkin form')!.closest('form')!.requestSubmit(); await wait(20) })
const type = async (el: HTMLTextAreaElement, v: string) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
})
const actions = () => audit.list().map(e => `${e.action} ${e.resource}`)
const toQuestions = async (meds: string[]) => {
  await pick('contact', 'ok'); await pick('plan', 'ok'); await next()
  for (const m of meds) await pick(`med-${m}`, 'yes')
  await pick('allergies', 'ok'); await next()
}
afterEach(() => vi.restoreAllMocks())

describe('rules', () => {
  it('opens check-in a set number of days ahead, for upcoming visits only', () => {
    const at = (days: number) => new Date(new Date(a1.start).getTime() - days * 86_400_000)
    expect(canCheckIn(a1, at(CHECK_IN_DAYS + 0.1))).toBe(false)
    expect(canCheckIn(a1, at(CHECK_IN_DAYS))).toBe(true)
    expect(canCheckIn(a1, at(-0.1))).toBe(false)
    expect(canCheckIn({ ...a1, status: 'Cancelled' }, at(1))).toBe(false)
  })
  it('offers only open times with the same provider, and only earlier ones for the waitlist', () => {
    expect(otherTimes(a1, ['2027-01-05T08:30'])).not.toContain('2027-01-05T08:30')
    expect(earlierTime(a1, [])).toBe('2027-01-05T08:30')
    expect(earlierTime({ ...a1, start: '2027-01-05T08:30' }, [])).toBeUndefined()
  })
  it('fills in Google Calendar with the same private details', () => {
    const u = new URL(googleCalendarLink(a1, 'Appointment')), p = u.searchParams
    expect(u.host).toBe('calendar.google.com')
    expect(p.get('dates')).toBe('20270108T093000/20270108T100000'); expect(p.get('ctz')).toBe('America/New_York')
    expect(p.get('location')).toBe('100 Sample Parkway, Suite 210, Springfield, OH 45000')
    expect(decodeURIComponent(u.href)).not.toMatch(/okafor|diabetes|jordan|oakridge|fast|lab|a1/i)
    expect(new URL(googleCalendarLink(a2, 'Appointment')).searchParams.has('location')).toBe(false)
  })
  it('writes a calendar file that gives away nothing about the patient, doctor, clinic or reason', () => {
    const file = calendarFile(a1, 'Appointment', new Date('2026-12-17T10:00:00Z'))
    expect(file).toContain('SUMMARY:Appointment\r\n')
    expect(file).toContain('DTSTART:20270108T093000\r\nDTEND:20270108T100000')
    expect(file).toContain('LOCATION:100 Sample Parkway\\, Suite 210\\, Springfield\\, OH 45000')
    expect(file).not.toMatch(/okafor|diabetes|jordan|oakridge|fast|lab/i)
    expect(calendarFile(a2, 'Appointment')).not.toMatch(/LOCATION|video/i)
  })
  it('keeps older saved settings, with the new features on', () => {
    const old = structuredClone(DEFAULT_CONFIG) as any
    old.practice.name = 'Older Clinic'; delete old.features.checkIn; delete old.features.waitlist
    expect(parseConfig(old)).toMatchObject({ practice: { name: 'Older Clinic' }, features: { checkIn: true, waitlist: true } })
  })
})

describe('checking in', () => {
  it('goes from Home to done, keeps answers on the way, and never logs or changes the record', async () => {
    const before = JSON.stringify(records.jordan)
    await mount(); await signIn('single')
    expect(q('.todo-item[data-todo=checkin]')!.getAttribute('href')).toBe('#appointments/checkin-a1')
    await go('appointments/checkin-a1')
    const { phone, address, email, plan, memberId } = records.jordan.patient
    for (const v of [phone, address, email, plan, memberId]) expect(q('.checkin')!.textContent).toContain(v)
    await next()
    expect(q('.error-box')!.textContent).toContain('Is the contact information right?')
    await pick('contact', 'change'); await next()
    expect(q('.error-box')!.textContent).toContain('Contact information: what changed?')
    expect(q('input[name=contactNote]')!.getAttribute('aria-invalid')).toBe('true')
    await click(byText('.error-box a', 'what changed')); expect(document.activeElement).toBe(q('input[name=contactNote]'))
    await setValue(q('input[name=contactNote]') as HTMLInputElement, 'New phone SECRET-1'); await pick('plan', 'ok'); await next()
    expect(q('h2')!.textContent).toContain('Step 2 of 5')
    expect(document.activeElement).toBe(q('.checkin h2'))
    await go('home'); expect(byText('.todo-item[data-todo=checkin]', 'Finish checking in')).toBeTruthy()
    await go('appointments/checkin-a1'); expect(q('.checkin h2')!.textContent).toContain('Step 2 of 5')
    for (const m of ['rx1', 'rx2']) await pick(`med-${m}`, 'yes')
    await pick('allergies', 'ok'); await next()
    expect(q('.error-box')!.textContent).toContain('Atorvastatin')
    await pick('med-rx3', 'no'); await next()
    for (const n of ['hospital', 'sick', 'ride']) {
      const all = [...$().querySelectorAll<HTMLInputElement>(`input[name=${n}]`)]
      expect(all.map(i => i.value)).toEqual(['no', 'yes']); expect(all.some(i => i.checked)).toBe(false)
      await pick(n, 'no')
    }
    await next(); await next()
    for (const n of ['agree', 'sign']) { const f = q(`input[name=${n}]`)!; expect(f.getAttribute('aria-invalid'), n).toBe('true'); expect($().querySelector(`#${f.getAttribute('aria-describedby')}`), n).not.toBeNull() }
    await click(q('input[name=agree]')); await setValue(q('input[name=sign]') as HTMLInputElement, 'Someone Else'); await next()
    expect(q('.error-box')!.textContent).toContain('Jordan Rivera')
    await setValue(q('input[name=sign]') as HTMLInputElement, ' jordan  rivera '); await next()
    expect(q('.checkin .facts')!.textContent).toContain('New phone SECRET-1')
    expect(q('.checkin .facts')!.textContent).toContain('Not taking it')
    for (const v of [plan, memberId]) expect(q('.checkin .facts')!.textContent).toContain(v)
    await next()
    expect(q('.checkin h2')!.textContent).toBe("You're checked in")
    await logDone()
    expect(actions()).toContain('PHI_REVEAL Patient/jordan/appointment/a1/contact-and-insurance')
    for (const v of [phone, address, email, memberId]) expect(JSON.stringify(audit.list())).not.toContain(v)
    expect(actions()).toContain('CHECKIN_SENT Patient/jordan/appointment/a1')
    expect(JSON.stringify(audit.list())).not.toContain('SECRET-1')
    expect(JSON.stringify({ ...sessionStorage, ...localStorage })).not.toContain('SECRET-1')
    expect(JSON.stringify(records.jordan)).toBe(before)
    await go('appointments'); expect(card('a1').textContent).toContain('Checked in')
    await go('home'); expect(q('.todo-item[data-todo=checkin]')).toBeNull()
  }, 20_000)

  it.each([['chest pain since this morning', 'emergency', '911'], ['me quiero morir, quiero morir', 'crisis', '988']])('stops for "%s"', async (words, kind, tel) => {
    await mount(); await signIn('single'); await go('appointments/checkin-a1')
    await toQuestions(['rx1', 'rx2', 'rx3'])
    for (const n of ['hospital', 'sick', 'ride']) await pick(n, 'no')
    await type(q('textarea[name=topic]') as HTMLTextAreaElement, words); await next()
    expect(q(`[data-notice=${kind}].urgent a[href="tel:${tel}"]`)).not.toBeNull()
    expect(q('.checkin h2')!.textContent).toContain('Step 3 of 5')
    await click(byText('.urgent button', "isn't happening now")); expect(q('.checkin h2')!.textContent).toContain('Step 4 of 5')
  }, 20_000)

  it('has a 911 notice and no accessibility problems on any step, in both languages', async () => {
    for (const lang of ['en', 'es'] as const) {
      await mount(); await signIn('caregiver')
      if (lang === 'es') await chooseLanguage('es')
      await openRecord('evelyn'); await go('appointments/checkin-eb1')
      const check = async () => {
        expect(q('[data-notice=emergency]')!.textContent).toContain('911')
        const r = await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })
        expect(r.violations.map(v => `${v.id}: ${v.nodes[0].html.slice(0, 120)}`)).toEqual([])
      }
      await check()
      await pick('contact', 'ok'); await pick('plan', 'change'); await setValue(q('input[name=planNote]') as HTMLInputElement, 'x'); await next(); await check()
      for (const m of records.evelyn.medications) await pick(`med-${m.id}`, 'unsure')
      await pick('allergies', 'ok'); await next(); await check()
      for (const n of ['hospital', 'sick', 'ride']) await pick(n, 'yes')
      await next(); expect(q('.checkin')!.textContent).toContain('Evelyn'); await check()
      await click(q('input[name=agree]')); await setValue(q('input[name=sign]') as HTMLInputElement, 'Marcus Bell'); await next(); await check()
      await next(); await check()
    }
  }, 60_000)

  it("keeps a teen's private questions out of a parent's reach", async () => {
    await mount(); await signIn('parent'); await openRecord('lucas'); await go('appointments')
    expect(q('a[href*="checkin-"]')).toBeNull()
    expect(card('lm1').textContent).toContain('Lucas can check in at the front desk')
    await go('appointments/checkin-lm1'); expect(q('.checkin')).toBeNull()
    await go('home'); expect(q('.todo-item[data-todo=checkin]')).toBeNull()
  })
})

describe('changing the time', () => {
  it('moves a visit in one step, keeping everything else about it', async () => {
    await mount(); await signIn('single'); await go('appointments')
    await click(inCard('a1', 'Reschedule'))
    await act(async () => { card('a1').querySelector('form')!.requestSubmit() })
    expect(card('a1').querySelector('.error')!.textContent).toContain('Pick a time')
    expect(card('a1').textContent).toContain('January 8')
    await click(q('input[name=move-a1][value="2027-01-12T15:30"]'))
    await act(async () => { card('a1').querySelector('form')!.requestSubmit(); await wait(20) })
    expect(card('a1').querySelector('.when')!.textContent).toContain('January 12')
    expect(card('a1').textContent).toContain('Fast for 8 hours')
    expect(document.activeElement).toBe(q('[data-item=a1]'))
    // Entries are fingerprinted in the background, so wait for this one.
    await until(() => actions().includes('APPOINTMENT_MOVED Patient/jordan/appointment/a1'))
    await logDone()
    expect(actions()).toContain('APPOINTMENT_MOVED Patient/jordan/appointment/a1')
    await click(inCard('a1', 'Reschedule'))
    expect(q('input[name=move-a1][value="2027-01-12T15:30"]')).toBeNull()
  })
  it('gives up the old time only when an earlier one is accepted', async () => {
    await mount(); await signIn('single'); await go('appointments')
    await click(inCard('a1', 'earlier time')); await click(inCard('a1', 'play an offer'))
    expect(card('a1').querySelector('.earlier')!.textContent).toContain('Simulated')
    await click(inCard('a1', 'Keep my time'))
    expect(card('a1').querySelector('.when')!.textContent).toContain('January 8')
    await click(inCard('a1', 'earlier time')); await click(inCard('a1', 'play an offer')); await click(inCard('a1', 'Take this time'))
    expect(card('a1').querySelector('.when')!.textContent).toContain('January 5')
    expect(inCard('a1', 'earlier time')).toBeUndefined()
  })
  it("doesn't leave an old date in the Home headline", async () => {
    await mount(); await signIn('parent'); await openRecord('lucas')
    expect(q('h1')!.textContent).toContain('January 13')
    await go('appointments'); await click(inCard('lm1', 'earlier time')); await click(inCard('lm1', 'play an offer')); await click(inCard('lm1', 'Take this time'))
    await go('home')
    expect(q('h1')!.textContent).toBe("Lucas's next visit is on Wednesday, January 6") // Sofia already has January 4
  })
  it("adds someone else's next visit from Home, logged on their record", async () => {
    await mount(); await signIn('caregiver')
    await click(byText('button', "Add Evelyn's next visit to a calendar"))
    const a = q('.family-card[data-record=evelyn] a[href*="calendar.google"]') as HTMLAnchorElement
    expect(a.rel).toContain('noreferrer'); expect(a.textContent).toContain('opens in a new tab')
    a.addEventListener('click', e => e.preventDefault()); await click(a); await logDone()
    expect(actions()).toContain('CALENDAR_OPENED Patient/evelyn/appointment/eb1/google')
  })
  it('saves the calendar file and logs it', async () => {
    const made: Blob[] = []
    Object.assign(URL, { createObjectURL: (b: Blob) => { made.push(b); return 'blob:x' }, revokeObjectURL: () => {} })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await mount(); await signIn('single'); await go('appointments'); await click(inCard('a2', 'Add to calendar'))
    expect(inCard('a2', 'Add to calendar')!.getAttribute('aria-expanded')).toBe('true')
    await click(inCard('a2', 'Apple, Outlook'))
    expect(made[0].type).toBe('text/calendar')
    await logDone()
    expect(actions()).toContain('CALENDAR_SAVED Patient/jordan/appointment/a2')
  })
})

it('hides each part the practice turns off', async () => {
  const c = structuredClone(DEFAULT_CONFIG); c.features.checkIn = false; c.features.waitlist = false
  await mount(); localStorage.setItem(PUBLISHED_KEY, JSON.stringify(c)); await mount({ keepStorage: true }); await signIn('single')
  expect(q('.todo-item[data-todo=checkin]')).toBeNull()
  await go('appointments')
  expect(q('a[href*="checkin-"]')).toBeNull(); expect(inCard('a1', 'earlier time')).toBeUndefined(); expect(inCard('a1', 'Reschedule')).toBeTruthy()
  await go('appointments/checkin-a1'); expect(location.hash).toBe('#home')
})
