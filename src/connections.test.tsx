// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { $, byText, click, go, mount, openRecord, setValue, signIn, until, logDone } from './test-helpers'
import { setSharing } from './choices'
import { PUBLISHED_KEY } from './config/live'
import { DEFAULT_CONFIG } from './config/schema'
import { HOSPITAL, outside } from './data/outside'
import { records } from './data/households'
import { dataEs } from './i18n/data-es'
import { danger, parseReading, SAMPLES } from './readings'
import { audit } from './security/audit'

const main = () => $().querySelector('main')!.textContent!
const submit = (sel: string) => act(async () => { $().querySelector<HTMLFormElement>(sel)!.requestSubmit() })
const input = (name: string) => $().querySelector<HTMLInputElement>(`input[name=${name}]`)!

describe('video visit', () => {
  it('goes from the device check to the end without ever asking for a camera or microphone', async () => {
    const ask = vi.fn(), enumerate = vi.fn()
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: ask, enumerateDevices: enumerate } })
    await mount()
    await signIn('single')
    await go('appointments')
    await click($().querySelector('.video-link'))
    await go('appointments/video-a2')
    expect(main()).toContain('Simulated.')
    await click(byText('button', 'Run the check'))
    expect(main()).toContain('Working (simulated)')
    await click(byText('button', 'Go to the waiting room'))
    expect(document.activeElement!.textContent).toBe('Waiting room')
    expect(main()).toContain('In an emergency, call or text 911.')
    await click(byText('button', 'start the call'))
    expect(document.activeElement!.textContent).toBe('Your call')
    const said = () => $().querySelectorAll('.said li').length
    expect(said()).toBe(1)
    await click(byText('button', 'Next line'))
    expect(said()).toBe(2)
    await click(byText('button', 'Mute'))
    expect(byText('button', 'Mute')!.getAttribute('aria-pressed')).toBe('true')
    await click(byText('button', 'Leave the call'))
    expect(document.activeElement!.textContent).toBe('The call has ended')
    expect(ask).not.toHaveBeenCalled()
    expect(enumerate).not.toHaveBeenCalled()
    await until(() => audit.list().some(e => e.action === 'VIDEO_LEFT'))
    await go('appointments')
    expect(main()).toContain('Endocrinology check-in')
  })

  it('shows the 911 or 988 notice for urgent words typed in the call', async () => {
    for (const [text, kind] of [['I have chest pain', 'emergency'], ['I want to die', 'crisis'], ['My blood sugar is fine', '']]) {
      await mount()
      await signIn('single')
      await go('appointments/video-a2')
      await click(byText('button', 'Go to the waiting room'))
      await click(byText('button', 'start the call'))
      await setValue(input('say'), text)
      await submit('form.say')
      expect($().querySelector('.urgent')?.getAttribute('data-notice') ?? '', text).toBe(kind)
      expect(main()).not.toContain('The AI has stopped')
    }
  })
})

describe('records from another hospital', () => {
  it('asks first, marks where each entry came from, keeps them apart, and disconnects', async () => {
    await mount()
    await signIn('single')
    await go('record/outside')
    expect(main()).not.toContain('Latex')
    await submit('main form')
    expect(document.activeElement).toBe(input('agree'))
    expect($().querySelector('#agree-error')).not.toBeNull()
    await click(input('agree'))
    await submit('main form')
    expect(document.activeElement!.textContent).toBe(`From ${HOSPITAL}`)
    const items = [...$().querySelectorAll('.outside li')]
    expect(items).toHaveLength(outside.jordan.length)
    for (const li of items) expect(li.textContent).toContain(`Source: ${HOSPITAL}`)
    expect(items.filter(li => li.textContent!.includes('Not on your record here'))).toHaveLength(2)
    await go('record')
    expect(main()).not.toContain('Latex')
    await go('record/download')
    expect(main()).not.toMatch(/Latex|Ibuprofen/)
    await go('record/outside')
    await click(byText('button', 'Disconnect'))
    expect(main()).not.toContain('Latex')
  })

  it('marks an item missing only when it really is missing, and has Spanish for every entry', () => {
    for (const [id, list] of Object.entries(outside)) {
      const r = records[id]
      const here = [...r.summary.allergies.map(a => a.name), ...r.medications.map(m => m.name), ...r.summary.immunizations.map(i => i.name)].join(' ')
      for (const e of list) {
        if (['allergy', 'medicine', 'vaccine'].includes(e.kind)) expect(!!e.missing, e.name).toBe(!here.includes(e.name.split(' ')[0]))
        expect(dataEs[e.name], e.name).toBeTruthy()
        expect(dataEs[e.detail], e.detail).toBeTruthy()
      }
    }
  })
})

describe('home readings', () => {
  it('shows the 911 notice for dangerous numbers only', () => {
    const cases: [Parameters<typeof danger>[0], ReturnType<typeof danger>][] = [
      [{ device: 'bp', a: 180, b: 90 }, 'bpHigh'], [{ device: 'bp', a: 150, b: 120 }, 'bpHigh'], [{ device: 'bp', a: 179, b: 119 }, null],
      [{ device: 'bp', a: 79, b: 55 }, 'bpLow'], [{ device: 'bp', a: 80, b: 50 }, null],
      [{ device: 'glucose', a: 53 }, 'sugarLow'], [{ device: 'glucose', a: 54 }, null], [{ device: 'glucose', a: 299 }, null], [{ device: 'glucose', a: 300 }, 'sugarHigh'],
    ]
    for (const [r, want] of cases) expect(danger(r), JSON.stringify(r)).toBe(want)
    for (const [device, s] of Object.entries(SAMPLES)) {
      for (const u of s.usual) expect(danger({ device: device as 'bp', ...u })).toBeNull()
      expect(danger({ device: device as 'bp', ...s.danger })).not.toBeNull()
    }
  })

  it('refuses numbers that can\'t be right', () => {
    for (const [a, b] of [['', ''], ['120', ''], ['80', '120'], ['1200', '80'], ['12a', '80'], ['-20', '80'], ['120', '120']]) expect(parseReading('bp', a, b), `${a}/${b}`).toBeNull()
    expect(parseReading('bp', ' 120', '80 ')).toEqual({ a: 120, b: 80 })
    expect(parseReading('glucose', '9', '')).toBeNull()
    expect(parseReading('glucose', '110', '')).toEqual({ a: 110 })
  })

  it('saves, warns and recovers on the page, and never logs the number', async () => {
    await mount()
    await signIn('single')
    await go('record/readings')
    expect(main()).toContain('Nobody watches these readings.')
    await click(byText('button', 'Take a blood pressure'))
    expect($().querySelector('.reading-saved')!.textContent).toMatch(/^Saved: \d+\/\d+ mmHg/)
    expect($().querySelector('.urgent')).toBeNull()
    await setValue(input('a'), '191'); await setValue(input('b'), '110')
    await submit('.reading-form')
    expect($().querySelector('.urgent')!.getAttribute('role')).toBe('alert')
    expect($().querySelector('.urgent')!.textContent).toMatch(/191\/110 mmHg.*Call 911/)
    await submit('.reading-form')
    expect(document.activeElement).toBe(input('a'))
    expect($().querySelector('#reading-error')).not.toBeNull()
    // A failed entry doesn't take the warning away; a later safe reading does.
    expect($().querySelector('.urgent')).not.toBeNull()
    await click(byText('button', 'Take a blood pressure'))
    expect($().querySelector('.urgent')).toBeNull()
    await until(() => audit.list().filter(e => e.action === 'READING_ADDED').length >= 3)
    await logDone()
    expect(audit.list().some(e => /191|110/.test(e.resource))).toBe(false)
  })
})

describe('who can open these', () => {
  const PAGES = ['appointments/video-sm1', 'record/outside', 'record/readings']
  it('keeps them from a parent of a teen and from a caregiver when a part is hidden', async () => {
    await mount()
    await signIn('parent')
    await openRecord('lucas')
    for (const p of PAGES) { await go(p); expect(['Appointments', 'Health summary'], p).toContain($().querySelector('h1')!.textContent) }
    await openRecord('sofia')
    await go('record/readings')
    expect(main()).toContain('no home device')
    await mount()
    setSharing('evelyn', 'usr-marcus', { hidden: ['results'] })
    await signIn('caregiver')
    await openRecord('evelyn')
    for (const p of PAGES.slice(1)) { await go(p); expect($().querySelector('h1')!.textContent, p).toBe('Health summary') }
    expect(byText('main a', 'Home readings')).toBeUndefined()
  })

  it('lets a caregiver add readings, but not connect a hospital', async () => {
    await mount()
    await signIn('caregiver')
    await openRecord('evelyn')
    await go('record/outside')
    expect(main()).toContain('Only Evelyn can connect')
    expect($().querySelector('main form')).toBeNull()
    await go('record/readings')
    expect(byText('button', 'Take a blood pressure')).toBeTruthy()
  })

  it('follows the practice\'s switches', async () => {
    const c = structuredClone(DEFAULT_CONFIG)
    c.features.video = c.features.outside = c.features.readings = false
    await mount()
    localStorage.setItem(PUBLISHED_KEY, JSON.stringify(c))
    await mount({ keepStorage: true })
    await signIn('single')
    await go('appointments')
    expect($().querySelector('.video-link')).toBeNull()
    for (const p of ['appointments/video-a2', 'record/outside', 'record/readings']) { await go(p); expect(location.hash, p).toContain('#home') }
  })
})
