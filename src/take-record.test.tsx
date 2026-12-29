// @vitest-environment jsdom
/** Taking a record out of the portal: printing, the FHIR file and simulated share codes. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import axe from 'axe-core'
import { $, byText, chooseLanguage, click, go, mount, openRecord, setValue, signIn, until, logDone } from './test-helpers'
import { audit } from './security/audit'
import { personaById, records } from './data/households'
import { allowed, fhirFile, PARTS, partsFor, shareCode } from './portable'
import { readBundle } from './fhir/results'
import { DEFAULT_CONFIG } from './config/schema'
import { PUBLISHED_KEY } from './config/live'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const access = (p: 'single' | 'parent' | 'caregiver', id: string) => personaById(p).access.find(a => a.recordId === id)!
const file = (p: 'single' | 'parent' | 'caregiver', id: string, parts = [...PARTS]) => fhirFile(records[id], records[id].appointments, access(p, id), parts) as any
const kinds = (b: any) => [...new Set(b.entry.map((e: any) => e.resource.resourceType))].sort()
const axeOk = async () => expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([])
const logged = async (a: string) => { await until(() => audit.list().some(e => e.action === a)); return audit.list().filter(e => e.action === a).at(-1)! }
const make = async (to = 'Eye clinic') => { await setValue(q('input[name=share-to]') as HTMLInputElement, to); await click(byText('form button', 'Make a share code')) }
afterEach(() => vi.restoreAllMocks())

describe('what can leave the portal', () => {
  it("never includes a teen's private parts, even when asked", () => {
    const a = access('parent', 'lucas')
    expect(partsFor(a)).toEqual(['about', 'immunizations'])
    expect(allowed(a, [...PARTS])).toEqual(['about', 'immunizations'])
    expect(kinds(file('parent', 'lucas'))).toEqual(['Immunization', 'Patient'])
  })

  it('makes a FHIR file with only the chosen parts, marked as test data', () => {
    expect(kinds(file('single', 'jordan'))).toEqual(['AllergyIntolerance', 'Condition', 'DiagnosticReport', 'DocumentReference', 'Encounter', 'Immunization', 'MedicationRequest', 'Observation', 'Patient'])
    const few = file('single', 'jordan', ['allergies'])
    expect(kinds(few)).toEqual(['AllergyIntolerance', 'Patient'])
    expect(JSON.stringify(few)).not.toContain('OFM-') // the record number is part of contact information
    for (const id of ['evelyn', 'marcus']) for (const e of file('caregiver', id).entry) {
      expect(e.resource.id).toMatch(/^[A-Za-z0-9.-]{1,64}$/)
      expect(e.resource.meta.tag[0].code).toBe('HTEST')
    }
    const b = file('caregiver', 'evelyn')
    expect(new Set(b.entry.map((e: any) => e.fullUrl)).size).toBe(b.entry.length)
    expect(readBundle(b).reports.map(r => r.id)).toEqual(readBundle(records.evelyn.bundle).reports.map(r => r.id)) // reads back the same
    const note = b.entry.find((e: any) => e.resource.resourceType === 'DocumentReference').resource.content[0].attachment.data
    expect(atob(note)).toContain('Assessment: Creatinine')
  })

  it('makes share codes with no look-alike characters', () => {
    const codes = Array.from({ length: 200 }, shareCode)
    for (const c of codes) expect(c).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/)
    expect(new Set(codes).size).toBe(200)
  })
})

describe('print and download', () => {
  it('prints and saves the chosen parts, and logs both', async () => {
    const print = vi.fn(); window.print = print
    let saved: Blob | undefined
    URL.createObjectURL = b => { saved = b as Blob; return 'blob:x' }; URL.revokeObjectURL = () => {}
    let name = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { name = this.download })
    await mount(); await signIn('single'); await go('record')
    await go(byText('a', 'Print or download')!.getAttribute('href')!.slice(1))
    expect(document.activeElement).toBe(q('h1'))
    await axeOk()
    for (const p of PARTS) if (p !== 'allergies') await click(q(`input[name=part][value=${p}]`))
    expect([...$().querySelectorAll('.record-parts h3')].map(h => h.textContent)).toEqual(['Allergies'])
    await click(byText('button', 'Print or save as PDF')); expect(print).toHaveBeenCalledOnce()
    expect((await logged('RECORD_PRINTED')).resource).toBe('Patient/jordan/record/allergies')
    await click(byText('button', 'Download a file'))
    expect(name).toBe('health-record.json')
    expect(saved!.size).toBeGreaterThan(200)
    expect((await logged('RECORD_DOWNLOADED')).resource).toBe('Patient/jordan/record/allergies')
    await click(q('input[name=part][value=allergies]')); await click(byText('button', 'Print or save as PDF'))
    expect(print).toHaveBeenCalledOnce()
    expect(q('[role=alert]')!.textContent).toBe('Choose at least one part.')
    expect(document.activeElement).toBe(q('input[name=part]'))
  })

  it("offers a parent only what they can see of a teen's record", async () => {
    await mount(); await signIn('parent'); await openRecord('lucas')
    for (const page of ['record/download', 'record/share']) {
      await go(page)
      expect([...$().querySelectorAll<HTMLInputElement>('input[name=part]')].map(i => i.value)).toEqual(['about', 'immunizations'])
      expect($().textContent).toContain('Other parts are private between Lucas and the care team')
    }
  })
})

describe('simulated share codes', () => {
  it('makes, opens and stops a code, and never logs the code or who it is for', async () => {
    await mount(); await signIn('single'); await go('record/share')
    expect($().textContent).toContain('Nobody outside this demo can use the code')
    await click(byText('form button', 'Make a share code'))
    expect(document.activeElement).toBe(q('input[name=share-to]'))
    expect(q('[role=alert]')!.textContent).toBe('Write who the code is for.')
    await click(q('input[name=part][value=visits]'))
    await make()
    expect(document.activeElement?.textContent).toBe('For Eye clinic')
    expect($().textContent).toContain('Ends Friday, December 18 at 10:00 AM')
    await axeOk()
    const code = q('.share-code .mono')!.textContent!
    await click(byText('.shares button', 'See what they see'))
    const view = q('.share-view')!.textContent!
    expect(view).toContain('Penicillin'); expect(view).not.toContain("Visit summaries and doctors' notes")
    const opened = await logged('SHARE_OPENED')
    expect(opened.actor).toBe('share-code') // not Jordan
    await axeOk()
    await click(byText('.shares button', 'Stop sharing'))
    expect(document.activeElement?.textContent).toBe('For Eye clinic')
    expect(q('.shares')!.textContent).toContain('Sharing stopped')
    expect(q('.shares button')).toBeNull(); expect(q('.share-code')).toBeNull()
    await logged('SHARE_STOPPED')
    await logDone()
    const log = JSON.stringify(audit.list())
    expect(log).not.toContain(code); expect(log).not.toContain('Eye clinic')
  })

  it('ends on time, belongs to one record, and is gone after sign-out', async () => {
    await mount(); await signIn('caregiver'); await openRecord('evelyn'); await go('record/share'); await make('Heart clinic')
    await click(byText('.shares button', 'skip to the end time')); expect(q('.shares')!.textContent).toContain('Sharing ended')
    await openRecord('marcus'); await go('record/share'); expect(q('.shares')).toBeNull()
    await click(byText('.topbar button', 'Sign out')); await signIn('caregiver'); await openRecord('evelyn'); await go('record/share')
    expect(q('.shares')).toBeNull()
  })

  it('works in Spanish, and the practice can turn it off without hiding downloads', async () => {
    await mount(); await signIn('single'); await chooseLanguage('es'); await go('record/share')
    expect(q('h1')!.textContent).toBe('Compartir con un médico'); await axeOk()
    await mount(); localStorage.setItem(PUBLISHED_KEY, JSON.stringify({ ...DEFAULT_CONFIG, features: { ...DEFAULT_CONFIG.features, sharing: false } }))
    await mount({ keepStorage: true }); await signIn('single'); await go('record')
    expect(byText('a', 'Share with a doctor')).toBeUndefined(); expect(byText('a', 'Print or download')).toBeTruthy()
    await go('record/share'); expect(q('input[name=share-to]')).toBeNull()
  })
})
