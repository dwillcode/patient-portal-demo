// @vitest-environment jsdom
/** After a visit: summaries, next steps, the doctor's note, and printing. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import axe from 'axe-core'
import { $, byText, chooseLanguage, click, go, mount, openRecord, signIn, until, logDone } from './test-helpers'
import { audit } from './security/audit'
import { records } from './data/households'
import { summaries, type Summary } from './data/summaries'
import { dataEs } from './i18n/data-es'
import { readBundle } from './fhir/results'
import { DEFAULT_CONFIG } from './config/schema'
import { PUBLISHED_KEY } from './config/live'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const row = (id: string) => q(`[data-item="${id}"]`)!.closest('li')!
const written = Object.entries(summaries).filter((e): e is [string, Summary] => e[1] !== 'hidden')
const axeOk = async () => expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([])
afterEach(() => vi.restoreAllMocks())

describe('summary data', () => {
  it('covers every completed visit, and nothing else', () => {
    const done = Object.values(records).flatMap(r => r.appointments.filter(a => a.status === 'Completed').map(a => a.id))
    expect(Object.keys(summaries).sort()).toEqual(done.sort())
  })
  it("never puts a teen's private visit in the page's code", () => {
    for (const a of records.lucas.appointments) if (a.status === 'Completed') expect(summaries[a.id]).toBe('hidden')
  })
  it('is translated, except the note', () => {
    const shown = written.flatMap(([, s]) => [s.why, ...s.decided, ...s.steps.map(x => x.text), ...(s.watch ? [s.watch] : [])])
    expect(shown.filter(s => !(s in dataEs))).toEqual([])
  })
  it('links each step to something in the same record', () => {
    for (const [id, s] of written) {
      const r = Object.values(records).find(r => r.appointments.some(a => a.id === id))!
      for (const { to } of s.steps) {
        if (to?.go === 'visit') expect(r.appointments.find(a => a.id === to.id)?.status, to.id).toBe('Upcoming')
        if (to?.go === 'results') expect(readBundle(r.bundle).reports.map(x => x.id)).toContain(to.id)
        if (to?.go === 'medications') expect(r.medications.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('visit summary page', () => {
  it('opens from the past visit, with focus on its title and links that say which visit', async () => {
    await mount(); await signIn('single'); await go('appointments')
    const a = row('a3').querySelector('a.summary-link')!
    expect(a.textContent).toContain('Annual physical')
    await go(a.getAttribute('href')!.slice(1))
    expect(document.activeElement).toBe(q('h1'))
    expect(q('h1')!.textContent).toBe('Visit summary')
    expect($().textContent).toContain('goal of 7%')
    for (const l of $().querySelectorAll('.summary li a.btn')) expect(document.getElementById(l.getAttribute('aria-describedby')!)?.textContent).toBeTruthy()
    await until(() => audit.list().some(e => e.action === 'VISIT_SUMMARY_OPENED'))
    await logDone()
    expect(audit.list().map(e => `${e.action} ${e.resource}`)).toContain('VISIT_SUMMARY_OPENED Patient/jordan/appointment/a3')
    await axeOk()
  })

  it('offers booking when the visit in a next step was cancelled, and neither when booking is off', async () => {
    await mount(); await signIn('single'); await go('appointments')
    await click([...row('a1').querySelectorAll('button')].find(b => b.textContent!.startsWith('Cancel'))); await click(byText('button', 'Yes, cancel'))
    await go('appointments/summary-a3')
    expect(byText('.summary li a', 'See the visit')).toBeUndefined()
    expect(byText('.summary li a', 'Book a visit')!.getAttribute('href')).toBe('#appointments/new-okafor')

    await mount(); localStorage.setItem(PUBLISHED_KEY, JSON.stringify({ ...DEFAULT_CONFIG, features: { ...DEFAULT_CONFIG.features, booking: false } }))
    await mount({ keepStorage: true }); await signIn('parent'); await go('appointments/summary-am1')
    expect($().textContent).toContain('Book the next yearly physical')
    expect(byText('.summary li a', 'Book a visit')).toBeUndefined()
  })

  it('prints with or without the note, and logs it', async () => {
    const print = vi.fn(); window.print = print
    await mount(); await signIn('single'); await go('appointments/summary-a4')
    const note = () => byText('.card', 'in the doctor\'s own words')!
    expect(note().classList.contains('no-print')).toBe(false)
    await click(q('input[name=with-note]'))
    expect(note().classList.contains('no-print')).toBe(true)
    await click(byText('.print-bar button', 'Print'))
    expect(print).toHaveBeenCalledOnce()
    expect(q('.print-only')!.textContent).toContain('Jordan Rivera')
    await until(() => audit.list().some(e => e.action === 'VISIT_SUMMARY_PRINTED'))
    expect(note().querySelector('.print-only')!.textContent).toContain('Hypoglycemia: Low blood sugar.')
    await logDone()
    expect(audit.list().map(e => e.action)).toContain('VISIT_SUMMARY_PRINTED')
  })

  it("keeps the note in English on a Spanish page, marked as English, with definitions in Spanish", async () => {
    await mount(); await signIn('caregiver'); await openRecord('evelyn'); await chooseLanguage('es')
    await go('appointments/summary-eb2')
    expect($().textContent).toContain('Hágase el hemograma')
    const note = q('.doctor-note')!
    expect(note.lang).toBe('en')
    const word = note.querySelector<HTMLElement>('[data-term=hypothyroidism]')!
    await click(word)
    const def = note.querySelector<HTMLElement>('.term-def')!
    expect(def.textContent).toContain('Tiroides poco activa')
    expect(def.closest('[lang]')!.getAttribute('lang')).toBe('es')
    await axeOk()
  })

  it("keeps a teen's summary private, even by its address", async () => {
    await mount(); await signIn('parent'); await openRecord('lucas'); await go('appointments')
    expect(row('lm0').textContent).toContain('private between Lucas and the care team')
    expect(row('lm0').querySelector('a.summary-link')).toBeNull()
    await go('appointments/summary-lm0'); expect(q('.summary')).toBeNull(); expect(q('h1')!.textContent).toBe('Appointments')
    await go('appointments/summary-a3'); expect(q('.summary')).toBeNull()
  })
})
