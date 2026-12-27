/**
 * SYNTHETIC DATA ONLY. A FHIR R4 searchset Bundle shaped like what a portal
 * would get back from GET [base]/DiagnosticReport?patient=...&_include=DiagnosticReport:result
 * Every value, name and identifier here is made up.
 */
import { LOINC, UCUM, V3_INTERP, type Bundle, type DiagnosticReport, type Observation, type Reference } from '../fhir/types'

const patientRef = { reference: 'Patient/jordan', display: 'Jordan Rivera' }
export const lab = { reference: 'Organization/oakridge-lab', display: 'Oakridge Lab Services' }
export const okafor = { reference: 'Practitioner/okafor', display: 'Dr. Amara Okafor' }

/** Builds a final, LOINC-coded lab Observation for one patient. */
export function makeObs(subject: Reference) {
  return (
    id: string, loinc: string, display: string, date: string, value: number, unit: string,
    range: { low?: number; high?: number }, interp?: 'H' | 'L' | 'N',
  ): Observation => ({
    resourceType: 'Observation', id, status: 'final',
    category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory', display: 'Laboratory' }] }],
    code: { coding: [{ system: LOINC, code: loinc, display }], text: display },
    subject,
    effectiveDateTime: `${date}T07:45:00-05:00`,
    issued: `${date}T15:10:00-05:00`,
    valueQuantity: { value, unit, system: UCUM, code: unit },
    ...(interp && { interpretation: [{ coding: [{ system: V3_INTERP, code: interp }] }] }),
    referenceRange: [{
      ...(range.low !== undefined && { low: { value: range.low, unit, system: UCUM, code: unit } }),
      ...(range.high !== undefined && { high: { value: range.high, unit, system: UCUM, code: unit } }),
    }],
  })
}

export const bundleOf = (resources: (DiagnosticReport | Observation)[]): Bundle => ({
  resourceType: 'Bundle',
  type: 'searchset',
  entry: resources.map(r => ({ fullUrl: `urn:demo:${r.resourceType}/${r.id}`, resource: r })),
})

const obs = makeObs(patientRef)

const A1C = '4548-4'
export const observations: Observation[] = [
  // Hemoglobin A1c history (the latest one is in the December report)
  obs('obs-a1c-2025-12', A1C, 'Hemoglobin A1c', '2025-12-10', 7.9, '%', { low: 4.0, high: 5.6 }, 'H'),
  obs('obs-a1c-2026-04', A1C, 'Hemoglobin A1c', '2026-04-11', 7.4, '%', { low: 4.0, high: 5.6 }, 'H'),
  obs('obs-a1c-2026-07', A1C, 'Hemoglobin A1c', '2026-07-15', 7.1, '%', { low: 4.0, high: 5.6 }, 'H'),
  obs('obs-a1c-2026-10', A1C, 'Hemoglobin A1c', '2026-10-02', 6.9, '%', { low: 4.0, high: 5.6 }, 'H'),
  obs('obs-a1c-2026-12', A1C, 'Hemoglobin A1c', '2026-12-12', 6.6, '%', { low: 4.0, high: 5.6 }, 'H'),
  // Lipid panel, December
  obs('obs-chol-2026-12', '2093-3', 'Total cholesterol', '2026-12-12', 168, 'mg/dL', { high: 199 }, 'N'),
  obs('obs-ldl-2026-12', '13457-7', 'LDL cholesterol', '2026-12-12', 92, 'mg/dL', { high: 99 }, 'N'),
  obs('obs-hdl-2026-12', '2085-9', 'HDL cholesterol', '2026-12-12', 44, 'mg/dL', { low: 40 }, 'N'),
  obs('obs-tg-2026-12', '2571-8', 'Triglycerides', '2026-12-12', 162, 'mg/dL', { high: 149 }, 'H'),
  // Basic metabolic panel, October
  obs('obs-glu-2026-10', '1558-6', 'Glucose, fasting', '2026-10-02', 118, 'mg/dL', { low: 70, high: 99 }, 'H'),
  obs('obs-creat-2026-10', '2160-0', 'Creatinine', '2026-10-02', 0.94, 'mg/dL', { low: 0.6, high: 1.3 }, 'N'),
  obs('obs-egfr-2026-10', '98979-8', 'eGFR', '2026-10-02', 98, 'mL/min/{1.73_m2}', { low: 60 }, 'N'),
  obs('obs-k-2026-10', '2823-3', 'Potassium', '2026-10-02', 4.3, 'mmol/L', { low: 3.5, high: 5.1 }, 'N'),
  obs('obs-na-2026-10', '2951-2', 'Sodium', '2026-10-02', 139, 'mmol/L', { low: 135, high: 145 }, 'N'),
]

const ref = (id: string) => ({ reference: `Observation/${id}` })

export const reports: DiagnosticReport[] = [
  {
    resourceType: 'DiagnosticReport', id: 'dr-a1c-2026-12', status: 'final',
    code: { coding: [{ system: LOINC, code: A1C, display: 'Hemoglobin A1c' }], text: 'Hemoglobin A1c' },
    subject: patientRef, effectiveDateTime: '2026-12-12T07:45:00-05:00', issued: '2026-12-12T15:10:00-05:00',
    performer: [lab], resultsInterpreter: [okafor], result: [ref('obs-a1c-2026-12')],
    conclusion: 'Improving steadily, and under the goal of 7% we set together. Keep the evening walks going.',
  },
  {
    // Released to the patient before any clinician has reviewed it.
    resourceType: 'DiagnosticReport', id: 'dr-lipid-2026-12', status: 'final',
    code: { coding: [{ system: LOINC, code: '57698-3', display: 'Lipid panel' }], text: 'Lipid panel' },
    subject: patientRef, effectiveDateTime: '2026-12-12T07:45:00-05:00', issued: '2026-12-12T15:10:00-05:00',
    performer: [lab], result: ['obs-chol-2026-12', 'obs-ldl-2026-12', 'obs-hdl-2026-12', 'obs-tg-2026-12'].map(ref),
  },
  {
    resourceType: 'DiagnosticReport', id: 'dr-bmp-2026-10', status: 'final',
    code: { coding: [{ system: LOINC, code: '51990-0', display: 'Basic metabolic panel' }], text: 'Basic metabolic panel' },
    subject: patientRef, effectiveDateTime: '2026-10-02T07:45:00-05:00', issued: '2026-10-02T15:10:00-05:00',
    performer: [lab], resultsInterpreter: [okafor],
    result: ['obs-glu-2026-10', 'obs-creat-2026-10', 'obs-egfr-2026-10', 'obs-k-2026-10', 'obs-na-2026-10'].map(ref),
    conclusion: 'Kidney function is normal. Fasting glucose fits with where your A1c was at the time.',
  },
]

export const resultsBundle: Bundle = bundleOf([...reports, ...observations])
