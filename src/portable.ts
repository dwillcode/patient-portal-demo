/**
 * Taking a record out of the portal: which parts can leave, the file for
 * another health system, and simulated share codes. The printable page, the
 * file and the share all ask `partsFor`, so none can hold more than the
 * account can see on screen.
 */
import { wholeCare } from './choices'
import { canOpen, type Access, type RecordData } from './data/households'
import { providers, type Appointment } from './data/patient'
import { summaries, type Summary } from './data/summaries'
import { LOINC, UCUM } from './fhir/types'

export const PARTS = ['about', 'allergies', 'conditions', 'medications', 'immunizations', 'vitals', 'results', 'visits'] as const
export type Part = (typeof PARTS)[number]

/** What a parent can see of a teen's record: the same as on the Health summary page. */
const LIMITED: Part[] = ['about', 'immunizations']
export const partsFor = (access: Access): Part[] => 
  access.level === 'full' ? PARTS.filter(p => (p === 'results' || p === 'medications' ? canOpen(access, p) : p === 'visits' ? wholeCare(access) : true)) : LIMITED
/** Drops anything the account can't see, whatever was asked for. */
export const allowed = (access: Access, wanted: Part[]): Part[] => partsFor(access).filter(p => wanted.includes(p))

/** Past visits that have a summary, newest first. */
export function pastVisits(appointments: Appointment[]): { visit: Appointment; summary: Summary }[] {
  return appointments
    .filter(a => a.status === 'Completed')
    .sort((a, b) => b.start.localeCompare(a.start))
    .flatMap(visit => { const s = summaries[visit.id]; return s && s !== 'hidden' ? [{ visit, summary: s }] : [] })
}

const TERM = 'http://terminology.hl7.org/CodeSystem'
const b64 = (s: string) => btoa(Array.from(new TextEncoder().encode(s), c => String.fromCharCode(c)).join(''))
const tidyId = (...bits: (string | number)[]) => bits.join('-').replace(/[^A-Za-z0-9.-]/g, '-').slice(0, 64)

/**
 * The chosen parts as a FHIR R4 collection Bundle. Every resource is tagged as
 * test data, so a real system that's given the file knows not to trust it.
 */
export function fhirFile(data: RecordData, appointments: Appointment[], access: Access, wanted: Part[], now = new Date()) {
  const parts = allowed(access, wanted), has = (p: Part) => parts.includes(p)
  const { patient: p, summary: s } = data
  const subject = { reference: `Patient/${p.id}`, display: p.name }
  const clinical = (kind: string) => ({ coding: [{ system: `${TERM}/${kind}`, code: 'active' }] })
  const [given, ...family] = p.name.split(' ')
  const quantity = (value: string, unit: string) => ({ value: Number(value), unit: unit || 'kg/m2', system: UCUM, code: { lb: '[lb_av]', in: '[in_i]', mmHg: 'mm[Hg]', bpm: '/min', '': 'kg/m2' }[unit] ?? unit })
  const code = (c: string, text: string) => ({ coding: [{ system: LOINC, code: c, display: text }], text })
  const VITAL: Record<string, string> = { 'Blood pressure': '85354-9', Weight: '29463-7', Height: '8302-2', BMI: '39156-5', Pulse: '8867-4' }

  const resources: Record<string, unknown>[] = [{
    // A name and birth date are always there: without them, nobody can tell whose record it is.
    resourceType: 'Patient', id: p.id, name: [{ text: p.name, family: family.join(' '), given: [given] }], birthDate: p.dob,
    ...(has('about') && {
      identifier: [{ type: { text: 'Medical record number' }, value: p.mrn }],
      telecom: [{ system: 'phone', value: p.phone }, { system: 'email', value: p.email }], address: [{ text: p.address }],
      generalPractitioner: [{ display: p.pcp }],
    }),
  }]
  if (has('allergies')) s.allergies.forEach((a, i) => resources.push({
    resourceType: 'AllergyIntolerance', id: tidyId(p.id, 'allergy', i + 1), clinicalStatus: clinical('allergyintolerance-clinical'), patient: subject,
    code: { text: a.name }, reaction: [{ manifestation: [{ text: a.reaction }], severity: a.severity.toLowerCase() }],
  }))
  if (has('conditions')) s.conditions.forEach((c, i) => resources.push({ resourceType: 'Condition', id: tidyId(p.id, 'condition', i + 1), clinicalStatus: clinical('condition-clinical'), subject, code: { text: c } }))
  if (has('medications')) data.medications.forEach(m => resources.push({
    resourceType: 'MedicationRequest', id: tidyId(m.id), status: 'active', intent: 'order', subject, medicationCodeableConcept: { text: `${m.name} ${m.dose}` },
    requester: { display: m.prescriber }, reasonCode: [{ text: m.forCondition }], dosageInstruction: [{ text: m.directions }],
  }))
  if (has('immunizations')) s.immunizations.forEach((v, i) => resources.push({ resourceType: 'Immunization', id: tidyId(p.id, 'vaccine', i + 1), status: 'completed', vaccineCode: { text: v.name }, patient: subject, occurrenceDateTime: v.date }))
  if (has('vitals')) s.vitals.forEach((v, i) => {
    const [top, bottom] = v.value.split('/')
    resources.push({
      resourceType: 'Observation', id: tidyId(p.id, 'vital', i + 1), status: 'final', subject, effectiveDateTime: v.date,
      category: [{ coding: [{ system: `${TERM}/observation-category`, code: 'vital-signs', display: 'Vital Signs' }] }],
      code: VITAL[v.label] ? code(VITAL[v.label], v.label) : { text: v.label },
      ...(bottom
        ? { component: [{ code: code('8480-6', 'Systolic blood pressure'), valueQuantity: quantity(top, v.unit) }, { code: code('8462-4', 'Diastolic blood pressure'), valueQuantity: quantity(bottom, v.unit) }] }
        : { valueQuantity: quantity(top, v.unit) }),
    })
  })
  if (has('results')) for (const e of data.bundle.entry ?? []) if (e.resource) resources.push({ ...e.resource })
  if (has('visits')) for (const { visit: v, summary: x } of pastVisits(appointments)) {
    const doctor = { display: providers.find(d => d.id === v.providerId)?.name, reference: `Practitioner/${v.providerId}` }
    resources.push(
      { resourceType: 'Encounter', id: tidyId(v.id), status: 'finished', class: { system: `${TERM}/v3-ActCode`, code: 'AMB', display: 'ambulatory' }, type: [{ text: v.type }], subject, participant: [{ individual: doctor }], period: { start: v.start.slice(0, 10) }, reasonCode: [{ text: x.why }] },
      { resourceType: 'DocumentReference', id: tidyId(v.id, 'note'), status: 'current', type: code('11506-3', 'Progress note'), subject, author: [doctor], context: { encounter: [{ reference: `Encounter/${tidyId(v.id)}` }] }, content: [{ attachment: { contentType: 'text/plain; charset=utf-8', language: 'en', data: b64(x.note.map(([part, text]) => `${part}: ${text}`).join('\n')) } }] },
    )
  }
  const test = { tag: [{ system: `${TERM}/v3-ActReason`, code: 'HTEST', display: 'test health data' }] }
  return {
    resourceType: 'Bundle', type: 'collection', timestamp: now.toISOString(), meta: test,
    entry: resources.map(r => ({ fullUrl: `urn:demo:${r.resourceType}/${r.id}`, resource: { ...r, meta: test } })),
  }
}

/** A simulated share. In memory only, so it ends at sign-out. */
export interface Share { id: string; code: string; to: string; parts: Part[]; ends: string; opened: boolean; over?: 'stopped' | 'expired' }
export const SHARE_HOURS = [1, 24, 168] as const

/** Eight characters with no look-alikes (no 0 or O, 1, I or L). */
export function shareCode(): string {
  const set = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out: string[] = []
  // Skips the few high values that would make some characters likelier than others.
  while (out.length < 8) for (const n of crypto.getRandomValues(new Uint8Array(16))) if (n < 248 && out.length < 8) out.push(set[n % set.length])
  return `${out.slice(0, 4).join('')}-${out.slice(4).join('')}`
}
