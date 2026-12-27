import { describe, expect, it } from 'vitest'
import { resultsBundle, observations } from '../data/fhir-bundle'
import type { Appointment } from '../data/patient'
import { explain } from './explain'
import { records } from '../data/households'
import { followUpFor, isOpen, trackerStep } from './followup'
import { rangeText, readBundle, toLabResult, trendFor } from './results'
import type { Observation } from './types'

const base = observations.find(o => o.id === 'obs-tg-2026-12')!

describe('reading FHIR Observations', () => {
  it('flattens a final numeric LOINC result and flags it from the range', () => {
    const r = toLabResult(base)!
    expect(r).toMatchObject({ loinc: '2571-8', value: 162, unit: 'mg/dL', high: 149, flag: 'high', date: '2026-12-12' })
  })

  it('skips results that are not final, not numeric or not LOINC-coded', () => {
    expect(toLabResult({ ...base, status: 'preliminary' })).toBeNull()
    expect(toLabResult({ ...base, status: 'entered-in-error' })).toBeNull()
    expect(toLabResult({ ...base, valueQuantity: { value: Number.NaN } })).toBeNull()
    expect(toLabResult({ ...base, valueQuantity: { value: '162' as unknown as number } })).toBeNull()
    expect(toLabResult({ ...base, code: { coding: [{ system: 'http://example.org', code: 'x' }] } })).toBeNull()
  })

  it('falls back to the lab interpretation when there is no range', () => {
    const o: Observation = { ...base, referenceRange: undefined }
    expect(toLabResult(o)!.flag).toBe('high')
    expect(toLabResult({ ...o, interpretation: undefined })!.flag).toBe('unknown')
  })

  it('builds reports with only their own results, newest first', () => {
    const { reports } = readBundle(resultsBundle)
    expect(reports.map(r => r.id)).toEqual(['dr-a1c-2026-12', 'dr-lipid-2026-12', 'dr-bmp-2026-10'])
    expect(reports[1].results.map(r => r.name)).toEqual(['Total cholesterol', 'LDL cholesterol', 'HDL cholesterol', 'Triglycerides'])
    expect(reports[1].reviewedBy).toBeUndefined()
    expect(reports[0].reviewedBy).toBe('Dr. Amara Okafor')
  })

  it('drops a report reference that points at a missing or bad Observation', () => {
    const bundle = structuredClone(resultsBundle)
    const lipid = bundle.entry!.find(e => e.resource?.id === 'dr-lipid-2026-12')!.resource as { result: { reference: string }[] }
    lipid.result.push({ reference: 'Observation/does-not-exist' })
    expect(readBundle(bundle).reports[1].results).toHaveLength(4)
  })

  it('makes a trend oldest first', () => {
    const { observations: obs } = readBundle(resultsBundle)
    expect(trendFor(obs, '4548-4').map(p => p.value)).toEqual([7.9, 7.4, 7.1, 6.9, 6.6])
  })

  it('writes ranges in words', () => {
    expect(rangeText({ low: 70, high: 99, unit: 'mg/dL' })).toBe('70 to 99 mg/dL')
    expect(rangeText({ high: 149, unit: 'mg/dL' })).toBe('149 mg/dL or lower')
    expect(rangeText({ low: 60, unit: 'mL/min' })).toBe('60 mL/min or higher')
  })
})

describe('plain-language explanations', () => {
  const { observations: obs } = readBundle(resultsBundle)
  const get = (id: string) => obs.find(o => o.id === id)!

  it('says what the test measures and where the result falls', () => {
    const e = explain(get('obs-tg-2026-12'))
    expect(e.status).toBe('Higher than the normal range')
    expect(e.meaning).toMatch(/fat in the blood/)
    expect(e.comparison).toBe("Your result is 162 mg/dL, which is above the lab's normal range of 149 mg/dL or lower.")
    expect(e.nextStep).toMatch(/book a follow-up/)
  })

  it('adds the diabetes goal for A1c, matched to the value', () => {
    expect(explain(get('obs-a1c-2026-12')).context).toMatch(/this result is under that/)
    expect(explain(get('obs-a1c-2026-04')).context).toMatch(/this result is above that/)
  })

  it('tells the patient nothing is needed when in range', () => {
    const e = explain(get('obs-ldl-2026-12'))
    expect(e.status).toBe('In the normal range')
    expect(e.context).toBeUndefined()
    expect(e.nextStep).toMatch(/Nothing to do/)
  })

  it('has an explanation for every test in every demo record', () => {
    for (const [id, rec] of Object.entries(records)) {
      for (const o of readBundle(rec.bundle).observations) expect(explain(o).meaning, `${id}: ${o.name}`).not.toMatch(/Your care team can tell you/)
    }
  })

  it("names whose result it is on someone else's record", () => {
    const e = explain(get('obs-tg-2026-12'), { self: false, name: 'Evelyn' })
    expect(e.comparison).toMatch(/^Evelyn's result is 162 mg\/dL/)
    expect(e.nextStep).toMatch(/with the doctor/)
    expect(explain(get('obs-ldl-2026-12'), { self: false, name: 'Evelyn' }).nextStep).toMatch(/unless the care team/)
  })

  it('handles an unknown test without guessing', () => {
    const e = explain({ ...get('obs-k-2026-10'), loinc: '0000-0', flag: 'unknown', low: undefined, high: undefined })
    expect(e.meaning).toMatch(/Your care team can tell you/)
    expect(e.comparison).toMatch(/didn't give a normal range/)
  })
})

describe('follow-up tracking', () => {
  const appt = (id: string, status: Appointment['status'], start: string, resultIds = ['obs-tg-2026-12']): Appointment =>
    ({ id, providerId: 'okafor', type: 'Results follow-up', start, minutes: 30, mode: 'In person', status, location: '', resultIds })

  it('suggests a follow-up for an out-of-range result with nothing booked', () => {
    expect(followUpFor('obs-tg-2026-12', 'high', []).kind).toBe('suggested')
    expect(followUpFor('obs-ldl-2026-12', 'normal', []).kind).toBe('not-needed')
  })

  it('moves from booked to done, and only counts linked visits', () => {
    const booked = followUpFor('obs-tg-2026-12', 'high', [appt('x', 'Upcoming', '2027-01-05T08:30'), appt('y', 'Upcoming', '2027-01-04T08:30', ['other'])])
    expect(booked.kind).toBe('booked')
    expect(booked.kind === 'booked' && booked.appt.id).toBe('x')
    expect(trackerStep(booked)).toBe(2)
    const done = followUpFor('obs-tg-2026-12', 'high', [appt('x', 'Completed', '2027-01-05T08:30')])
    expect(done.kind).toBe('done')
    expect(isOpen(done)).toBe(false)
  })

  it('reopens when the visit is cancelled, and a new booking wins', () => {
    const c = followUpFor('obs-tg-2026-12', 'high', [appt('x', 'Cancelled', '2027-01-05T08:30')])
    expect(c.kind).toBe('cancelled')
    expect(isOpen(c)).toBe(true)
    expect(followUpFor('obs-tg-2026-12', 'high', [appt('x', 'Cancelled', '2027-01-05T08:30'), appt('z', 'Upcoming', '2027-01-12T15:30')]).kind).toBe('booked')
  })
})
