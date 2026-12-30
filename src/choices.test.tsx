// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { $, byText, click, go, mount, openRecord, setValue, signIn, until, logDone, wait } from './test-helpers'
import { PHARMACIES, SHAREABLE, setSharing, wholeCare, type Shareable } from './choices'
import { canOpen, personaById, records } from './data/households'
import { partsFor, fhirFile } from './portable'
import { audit } from './security/audit'

const main = () => $().querySelector('main')!.textContent!
const flip = (s: Shareable) => click($().querySelector(`input[name="share-${s}"]`))
const out = async () => { await click(byText('.topbar button', 'Sign out')); await until(() => !!$().querySelector('.signin')) }
const evelynFor = (hidden: Shareable[]) => ({ ...personaById('caregiver').access[1], hidden })

describe('what a caregiver can see', () => {
  it('closes a part everywhere once Evelyn turns it off, and says so', async () => {
    await mount()
    await signIn('sharing')
    expect($().querySelector('h1')!.textContent).toContain('You have new results')
    await go('choices/sharing')
    expect(document.activeElement!.textContent).toBe('Who can see your record')
    await flip('results')
    await flip('messages')
    await until(() => audit.list().filter(e => e.action === 'SHARING_CHANGED' && e.actor === 'usr-evelyn').length >= 2)
    await logDone()
    expect(audit.list().some(e => e.resource === 'Patient/evelyn/sharing/usr-marcus/results-off')).toBe(true)
    await out()

    await signIn('caregiver')
    expect(main()).not.toContain('Evelyn\'s record has new results')
    const card = () => $().querySelector('.family-card[data-record="evelyn"]')!
    expect(card().textContent).not.toMatch(/New test|New message|follow-up/)
    expect(card().textContent).toContain('Not shared with you: Test results, Messages.')
    await openRecord('evelyn')
    expect($().querySelector('h1')!.textContent).not.toContain('results')
    expect(document.title).not.toContain('unread')
    const nav = [...$().querySelectorAll('.nav-item')].map(a => a.getAttribute('href'))
    expect(nav).not.toContain('#results')
    expect(nav).not.toContain('#messages')
    expect(nav).toContain('#medications')
    for (const r of ['results', 'results/ev-dr-cbc-tsh', 'messages', 'messages/et1', 'messages/new']) {
      await go(`${r}?for=evelyn`)
      expect(main(), r).toContain('Evelyn chose not to share this part')
      expect(main(), r).not.toMatch(/TSH|Hemoglobin|thyroid pill/i)
    }
    // Pages that mix parts stay shut, and a copy leaves the hidden part out.
    for (const r of ['appointments/summary-eb2', 'appointments/prep-eb1', 'appointments/checkin-eb1']) { await go(r); expect($().querySelector('h1')!.textContent, r).toBe('Appointments') }
    expect(main()).toContain("covers parts that Evelyn doesn't share")
    await go('record/download')
    expect([...$().querySelectorAll('input[name=part]')].map(i => (i as HTMLInputElement).value)).not.toContain('results')
    expect(main()).not.toMatch(/TSH|Hemoglobin/)
  })

  it('takes the whole record away when all sharing stops, and gives it back', async () => {
    await mount()
    await signIn('sharing')
    await go('choices')
    await click(byText('button', 'Stop all sharing'))
    expect(document.activeElement!.textContent).toBe('Keep sharing')
    await click(byText('button', 'Yes, stop sharing'))
    expect(document.activeElement!.textContent).toBe('Who can see your record')
    await out()
    expect(byText('.person-card', 'Marcus Bell')!.textContent).toContain('Own record only')
    expect(byText('.person-card', 'Marcus Bell')!.textContent).not.toContain('Things to try')
    await signIn('caregiver')
    expect($().querySelector('.sw-toggle')).toBeNull()
    await go('results/ev-dr-cbc-tsh?for=evelyn')
    expect(main()).not.toMatch(/TSH|Evelyn/)
    await out()
    await signIn('sharing')
    await go('choices')
    await click(byText('button', 'Share again'))
    await out()
    expect(byText('.person-card', 'Marcus Bell')!.textContent).toContain('Can open 2 records')
  })

  it('leaves each hidden part out of the page, the pages that mix parts, and the file', () => {
    const { appointments } = records.evelyn
    const inFile: Partial<Record<Shareable, string>> = { results: 'DiagnosticReport', medications: 'MedicationRequest' }
    for (const s of SHAREABLE) {
      const a = evelynFor([s])
      expect(canOpen(a, s)).toBe(false)
      expect(wholeCare(a), s).toBe(s === 'billing')
      expect(partsFor(a).includes('visits'), s).toBe(s === 'billing')
      if (inFile[s]) expect(JSON.stringify(fhirFile(records.evelyn, appointments, a, ['results', 'medications', 'visits']))).not.toContain(inFile[s])
    }
  })

  it('opens every page for Marcus with every part off, without showing any of them', async () => {
    await mount()
    setSharing('evelyn', 'usr-marcus', { hidden: [...SHAREABLE] })
    await signIn('caregiver')
    await openRecord('evelyn')
    for (const r of ['home', 'appointments', 'messages', 'care-team', 'results', 'medications', 'billing', 'record', 'choices']) {
      await go(r)
      expect($().querySelector('h1'), r).not.toBeNull()
      expect(main(), r).not.toMatch(/TSH|Amlodipine|osteoporosis|\$25|January 12|Jan 12|Sulfa|Bone density/)
    }
  })

  it('shows who wrote a message sent for Evelyn, and gives Marcus no switches', async () => {
    await mount()
    await signIn('sharing')
    await go('messages/et1')
    expect($().querySelector('.b-meta')!.textContent).toContain('Marcus Bell for Evelyn')
    await out()
    await signIn('caregiver')
    await go('choices?for=evelyn')
    expect($().querySelector('input[name^="share-"]')).toBeNull()
    expect(main()).toContain('Evelyn chooses what you can see')
  })
})

describe('the activity log', () => {
  it('shows Evelyn what Marcus did on her record, and shows Marcus nothing of hers', async () => {
    await mount()
    await signIn('caregiver')
    await go('results?for=evelyn')
    await out()
    await signIn('sharing')
    await go('choices')
    await flip('billing')
    await until(() => audit.list().some(e => e.resource.endsWith('usr-marcus/billing-off')))
    await go('security')
    const who = () => [...$().querySelectorAll('.log tbody tr')].map(r => r.children[2].textContent)
    expect(new Set(who())).toEqual(new Set(['You', 'Marcus Bell']))
    await out()
    await signIn('caregiver')
    await go('security')
    expect(new Set(who())).toEqual(new Set(['You']))
    expect(main()).not.toContain('billing-off')
  })
})

describe('when results show', () => {
  it('holds back only unreviewed results, everywhere, and opens them on request', async () => {
    await mount()
    await signIn('sharing')
    await go('choices/results')
    await click($().querySelector('input[name=timing][value=reviewed]'))
    await go('home')
    expect($().querySelector('h1')!.textContent).not.toContain('new results')
    expect(main()).toContain('1 new result is waiting')
    await go('results')
    expect(main()).toContain('1 new result is waiting')
    expect(main()).toContain('Kidney function panel')
    expect(main()).not.toMatch(/TSH|Blood count/)
    await go('record/download')
    expect(main()).toContain("1 result still waiting for review isn't included")
    // The visit note still says the test was ordered; its result isn't there.
    expect(main()).not.toMatch(/5\.8 mIU|11\.4 g/)
    await go('results')
    await click(byText('button', 'Show it now'))
    await until(() => document.activeElement?.getAttribute('data-item') === 'ev-dr-cbc-tsh')
    expect(document.activeElement!.getAttribute('data-item')).toBe('ev-dr-cbc-tsh')
    expect(main()).toContain('TSH')
    // It's Evelyn's own choice: Marcus still sees results right away.
    await out()
    await signIn('caregiver')
    await go('results?for=evelyn')
    expect(main()).toContain('Blood count and thyroid')
  })
})

describe('pharmacy, reminders and topics', () => {
  it('sends refills to the chosen pharmacy', async () => {
    await mount()
    await signIn('sharing')
    await go('choices/pharmacy')
    await click($().querySelector('input[name=pharmacy][value=mail]'))
    await go('medications')
    expect(main()).toContain(`Refills go to ${PHARMACIES[2].name}`)
    await click(byText('button', 'Request refill'))
    expect($().querySelector('.toasts')!.textContent).toContain(PHARMACIES[2].name)
  })

  it('adds, checks, edits and removes a pharmacy, and keeps what was typed out of the log', async () => {
    const f = (n: string) => $().querySelector(`input[name="pharmacy-${n}"]`) as HTMLInputElement
    const on = () => ($().querySelector('input[name=pharmacy]:checked') as HTMLInputElement).value
    await mount(); await signIn('sharing'); await go('choices/pharmacy')
    await click(byText('button', 'Add a pharmacy'))
    expect(document.activeElement!.textContent).toBe('Add a pharmacy')
    await setValue(f('phone'), '12'); await click(byText('button', 'Save and use this pharmacy'))
    expect($().querySelectorAll('.pharmacy-form [role=alert]').length).toBe(3)
    expect(document.activeElement).toBe(f('name'))
    await setValue(f('name'), 'Zebra Drugs'); await setValue(f('address'), '9 Hidden Way'); await setValue(f('phone'), '(555) 010-2222')
    await click(byText('button', 'Save and use this pharmacy')); await wait(20)
    expect(on()).toBe('own-1'); expect((document.activeElement as HTMLInputElement).value).toBe('own-1')
    await click(byText('button', 'Edit: Zebra Drugs')); await setValue(f('name'), 'Zebra Two'); await click(byText('button', 'Save changes'))
    await go('medications'); expect(main()).toContain('Refills go to Zebra Two')
    await go('choices/pharmacy'); await click(byText('button', 'Remove: Zebra Two'))
    expect(on()).toBe('corner'); expect(main()).not.toContain('Zebra')
    await logDone()
    const log = JSON.stringify(audit.list())
    for (const w of ['own-1/added', 'own-1/edited', 'own-1/removed']) expect(log).toContain(w)
    expect(log).not.toMatch(/Zebra|Hidden Way|010-2222/)
  })

  it('can remind by text and email together', async () => {
    await mount(); await signIn('single'); await go('choices/reminders')
    const shown = () => [...$().querySelectorAll('.phone')].map(e => e.getAttribute('data-by'))
    expect(shown()).toEqual(['text'])
    await click($().querySelector('input[name=remind][value=both]'))
    expect(shown()).toEqual(['text', 'email'])
    await logDone(); expect(JSON.stringify(audit.list())).toContain('reminders/both')
  })

  it('never names a condition, test or medicine in a reminder', async () => {
    for (const p of ['single', 'caregiver', 'parent', 'sharing'] as const) {
      await mount()
      await signIn(p)
      await go('choices/reminders')
      await click($().querySelector('input[name=remind][value=both]'))
      const text = [...$().querySelectorAll('.phone')].map(e => e.textContent).join(' ').toLowerCase()
      for (const a of personaById(p).access) {
        const r = records[a.recordId]
        for (const w of [...r.summary.conditions, ...r.medications.map(m => m.name), ...r.appointments.map(v => v.type), ...r.threads.map(t => t.subject), r.patient.preferred]) expect(text).not.toContain(w.toLowerCase())
      }
      await click($().querySelector('input[name=remind][value=none]'))
      await until(() => !$().querySelector('.phone'))
      expect($().querySelector('.phone')).toBeNull()
    }
  }, 15_000)

  it('suggests who to write to, with 911 first', async () => {
    await mount()
    await signIn('parent')
    await go('messages/new?for=sofia')
    const form = $().querySelector('form.form')!
    expect(form.textContent!.indexOf('911')).toBeLessThan(form.textContent!.indexOf('What is it about?'))
    const to = () => $().querySelector<HTMLSelectElement>('select[name=to]')!.value
    for (const [topic, who] of [['bill', 'billing'], ['results', 'shah'], ['sick', 'nurse']]) {
      await setValue($().querySelector<HTMLSelectElement>('select[name=topic]')!, topic)
      expect(to()).toBe(who)
    }
    expect($().querySelector('.suggest')!.textContent).toContain('call (555) 010-4400')
  })
})
