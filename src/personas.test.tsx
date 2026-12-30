// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { $, byText, click, go, mount, openRecord, signIn, until, logDone } from './test-helpers'
import { audit } from './security/audit'
import { AuditLog } from './security/audit'
import { photos } from './data/photos'

/** Opens a report's panel if it isn't open already. */
async function openPanel(name: string) {
  const b = byText('.panel-head', name)!
  if (b.getAttribute('aria-expanded') !== 'true') await click(b)
}
const whose = () => $().querySelector('.whose')?.textContent ?? ''
const navLabels = () => [...$().querySelectorAll('.nav-item')].map(a => a.textContent?.replace(/\d+ unread/, '').replace(/[, ]+$/, '').trim())

async function bookFirstFollowUp(reportName: string) {
  await go('results')
  await openPanel(reportName)
  await click(byText('button', 'Book a follow-up'))
  const form = byText('form', 'Book a follow-up for') as HTMLFormElement
  await click(form.querySelector('input[name="slot"]'))
  await click(byText('button', 'Book visit'))
  expect($().textContent).toContain('Booked for')
}

describe('single patient (Jordan)', () => {
  it('has no record switcher and sees only their own record', async () => {
    await mount()
    await go('home')
    await signIn('single')
    expect($().querySelector('.sw-toggle')).toBeNull()
    expect($().querySelector('.who-top')?.textContent).toContain('Jordan Rivera')
    expect($().querySelector('h1')?.textContent).toContain('A1c is down to 6.6%')
    await go('messages')
    expect($().textContent).toContain('Secure messages with your care team')
    await bookFirstFollowUp('Lipid panel')
  })
})

describe('caregiver with proxy access (Marcus for Evelyn)', () => {
  it('switches to Evelyn, shows whose record is open, and logs the switch under Marcus', async () => {
    await mount()
    await go('home')
    await signIn('caregiver')
    expect(whose()).toContain('your own record')
    await openRecord('evelyn')
    expect(whose()).toContain("Evelyn Bell's record")
    expect(whose()).toContain('caregiver access, granted by Evelyn Bell')
    await go('home')
    expect($().querySelector('h1')?.textContent).toContain("Evelyn has new results")
    expect(document.title).toContain('Evelyn Bell')

    await logDone()
    const last = audit.list().filter(e => e.action === 'RECORD_SWITCHED').at(-1)!
    expect(last.actor).toBe('usr-marcus')
    expect(last.resource).toBe('Patient/evelyn')
    expect(await AuditLog.verify(audit.list())).toBeNull()
  })

  it("explains Evelyn's results by name and books a follow-up on her record", async () => {
    await go('results')
    expect($().textContent).toContain("Not reviewed by Evelyn's doctor yet")
    await openPanel('Blood count and thyroid')
    expect($().textContent).toContain("Evelyn's result is 5.8 mIU/L, which is above the lab's normal range")
    await click(byText('button', 'Book a follow-up'))
    const form = byText('form', 'Book a follow-up for') as HTMLFormElement
    expect(form.textContent).toContain('For Evelyn Bell')
    await click(form.querySelector('input[name="slot"]'))
    await click(byText('button', 'Book visit'))
    expect($().textContent).toContain('Booked for')
    // The access log hashes each entry before storing it, so wait for it.
    const booked = () => audit.list().some(e => e.actor === 'usr-marcus' && e.resource.startsWith('Patient/evelyn/') && e.action === 'APPOINTMENT_BOOKED')
    await until(booked)
    expect(booked()).toBe(true)
  })

  it("signs messages as Marcus on Evelyn's behalf, and keeps Marcus's own record separate", async () => {
    await go('messages')
    await click(byText('.thread-btn', 'levothyroxine'))
    expect($().textContent).toContain('Marcus Bell for Evelyn')
    await openRecord('marcus')
    await go('appointments')
    expect($().textContent).not.toContain('thyroid check')
    expect($().textContent).toContain('Annual physical')
  })
})

describe('parent with several children (Alicia)', () => {
  it('opens each child and keeps their data apart', async () => {
    await mount()
    await go('home')
    await signIn('parent')
    await click($().querySelector('.sw-toggle'))
    const options = [...$().querySelectorAll('.sw-option')].map(o => o.textContent ?? '')
    expect(options).toHaveLength(5)
    expect(options.find(o => o.includes('Lucas'))).toContain('Limited access')
    await click($().querySelector('.sw-toggle'))

    await openRecord('sofia')
    await go('home')
    expect($().querySelector('h1')?.textContent).toContain('asthma plan')
    await go('medications')
    expect($().textContent).toContain('Albuterol')
    await go('messages')
    expect($().textContent).toContain('School asthma action plan')

    await openRecord('mateo')
    await go('medications')
    expect($().textContent).toContain('No current prescriptions')
    await go('results')
    expect($().textContent).toContain('No results yet')
  })

  it("limits Lucas's record and says why", async () => {
    await openRecord('lucas')
    expect(whose()).toContain('Limited access')
    expect(navLabels()).not.toContain('Messages')
    expect(navLabels()).not.toContain('Test results')
    expect(navLabels()).toContain('Appointments')
    await go('messages')
    expect($().textContent).toContain("This part of Lucas's record is private")
    await logDone()
    expect(audit.list().at(-1)?.resource).not.toBe('Patient/lucas/messages')
    await go('record')
    expect($().textContent).toContain('Immunizations')
    expect($().textContent).not.toContain('Allergies')
    await go('billing')
    expect($().textContent).toContain('Each bill names the parent it goes to')
  })

  it('highlights the balance card only when something is owed', async () => {
    await openRecord('mateo')
    await go('billing')
    expect($().querySelector('.balance')?.classList.contains('due')).toBe(true)
    await openRecord('sofia')
    await go('billing')
    expect($().querySelector('.balance')?.textContent).toContain('$0.00')
    expect($().querySelector('.balance')?.classList.contains('due')).toBe(false)
  })

  it('books a follow-up from a result on a child record', async () => {
    await openRecord('sofia')
    await go('results')
    await openPanel('Hemoglobin check')
    await click(byText('button', 'Book one anyway'))
    const form = byText('form', 'Book a follow-up for') as HTMLFormElement
    expect(form.textContent).toContain('For Sofia Moreno')
    expect((form.querySelector('select') as HTMLSelectElement).value).toBe('shah')
    await click(form.querySelector('input[name="slot"]'))
    await click(byText('button', 'Book visit'))
    expect($().textContent).toContain('Booked for')
  })

  it('tells two children with the same name apart by photo and date of birth', async () => {
    await click($().querySelector('.sw-toggle'))
    const sofias = [...$().querySelectorAll('.sw-option')].filter(o => o.textContent?.includes('Sofia Moreno'))
    expect(sofias).toHaveLength(2)
    expect(sofias[0].textContent).toContain('Date of birth: Jun 3, 2017')
    expect(sofias[1].textContent).toContain('Date of birth: Feb 10, 2022')
    expect(sofias.every(o => o.querySelector('.avatar[aria-hidden="true"]'))).toBe(true)
    const cells = sofias.map(o => o.querySelector('.avatar')!.getAttribute('data-cell'))
    expect(cells[0]).not.toBe(cells[1])
    await click($().querySelector('.sw-option[data-record="sofia-c"]'))
    expect(whose()).toContain('date of birth Feb 10, 2022')
    expect($().querySelector('.sw-toggle')?.textContent).toContain('Born Feb 10, 2022')
    await go('record')
    const photo = $().querySelector('.id-photo [role="img"]')
    expect(photo?.getAttribute('aria-label')).toBe('Photo of Sofia Moreno, taken at the new-patient visit on Nov 14, 2025. AI-generated picture of a fictional person.')
    expect((photo!.querySelector('.avatar-face') as HTMLElement).style.backgroundImage).toContain('faces/patients.jpg')
  })

  it('closes the switcher with Escape and returns focus to its button', async () => {
    const toggle = $().querySelector<HTMLButtonElement>('.sw-toggle')!
    await click(toggle)
    expect(document.activeElement?.getAttribute('aria-current')).toBe('true')
    await act(async () => { document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
    expect($().querySelector('.sw-panel')).toBeNull()
    expect(document.activeElement).toBe(toggle)
  })

  it("shows the account holder's photo beside Signed in as, whoever's record is open", async () => {
    await openRecord('mateo')
    const photo = $().querySelector('.who-top .avatar')
    expect(photo?.getAttribute('data-cell')).toBe(String(photos.alicia.cell))
    expect(photo?.getAttribute('aria-hidden')).toBe('true')
    await go('billing')
  })

  it('lists the hero items as bullets, with the photo of the patient each one is about', async () => {
    const items = () => [...$().querySelectorAll('.hero ul.hero-points > li')]
    await openRecord('alicia')
    await go('home')
    expect(items().map(li => li.textContent)).toEqual([
      "Sofia's school asthma plan is due January 6.",
    ])
    expect(items().map(li => li.querySelector('.avatar')?.getAttribute('data-cell') ?? null)).toEqual([String(photos.sofia.cell)])
  })
})
