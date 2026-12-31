import { describe, expect, it } from 'vitest'
import { canOpen, LIMITED_SECTIONS, personaById, personas, records } from './households'
import { readBundle } from '../fhir/results'

describe('demo households', () => {
  it('has the account types asked for', () => {
    expect(personas.map(p => p.id)).toEqual(['parent', 'teen', 'coparent', 'caregiver', 'sharing', 'single'])
    const [single, caregiver, parent] = ['single', 'caregiver', 'parent'].map(personaById)
    expect(single.access).toHaveLength(1)
    expect(caregiver.access.filter(a => a.relation === 'caregiver')).toHaveLength(1)
    expect(parent.access.filter(a => a.relation === 'parent').length).toBeGreaterThanOrEqual(2)
  })

  it('opens with the account holder\'s own record first', () => {
    for (const p of personas) expect(p.access[0].relation, p.id).toBe('self')
  })

  it('points every access at a real record, and every proxy has a grant and an end date', () => {
    for (const p of personas) {
      for (const a of p.access) {
        expect(records[a.recordId], `${p.id} -> ${a.recordId}`).toBeTruthy()
        if (a.relation !== 'self') { expect(a.grantedBy).toBeTruthy(); expect(a.expires).toBeTruthy() }
        if (a.level === 'limited') expect(a.limitNote).toBeTruthy()
      }
    }
  })

  it('keeps each record\'s results to that patient and links follow-ups to real results', () => {
    for (const [id, rec] of Object.entries(records)) {
      const { observations } = readBundle(rec.bundle)
      for (const e of rec.bundle.entry ?? []) {
        const subject = (e.resource as { subject?: { reference?: string } }).subject?.reference
        expect(subject, `${id}: ${e.resource?.id}`).toBe(`Patient/${id}`)
      }
      for (const a of rec.appointments) for (const r of a.resultIds ?? []) expect(observations.some(o => o.id === r), `${id}: ${r}`).toBe(true)
    }
  })

  it('limits a teen record to visits, bills, immunizations and account pages', () => {
    const lucas = personaById('parent').access.find(a => a.recordId === 'lucas')!
    expect(lucas.level).toBe('limited')
    for (const s of ['messages', 'results', 'medications'] as const) expect(canOpen(lucas, s)).toBe(false)
    for (const s of LIMITED_SECTIONS) expect(canOpen(lucas, s)).toBe(true)
    const sofia = personaById('parent').access.find(a => a.recordId === 'sofia')!
    expect(canOpen(sofia, 'messages')).toBe(true)
  })
})
