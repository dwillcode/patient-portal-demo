/**
 * The slice of FHIR R4 that the results screen reads. Field names match the
 * spec (hl7.org/fhir/R4) so the same code can read a real FHIR server's
 * Observation and DiagnosticReport resources later.
 */
export interface Coding { system?: string; code?: string; display?: string }
export interface CodeableConcept { coding?: Coding[]; text?: string }
export interface Quantity { value?: number; unit?: string; system?: string; code?: string }
export interface Reference { reference?: string; display?: string }
export interface ReferenceRange { low?: Quantity; high?: Quantity; text?: string }
export interface Annotation { text: string }

export interface Observation {
  resourceType: 'Observation'
  id: string
  status: 'registered' | 'preliminary' | 'final' | 'amended' | 'corrected' | 'cancelled' | 'entered-in-error' | 'unknown'
  category?: CodeableConcept[]
  code: CodeableConcept
  subject?: Reference
  effectiveDateTime?: string
  issued?: string
  valueQuantity?: Quantity
  interpretation?: CodeableConcept[]
  referenceRange?: ReferenceRange[]
  note?: Annotation[]
}

export interface DiagnosticReport {
  resourceType: 'DiagnosticReport'
  id: string
  status: 'registered' | 'partial' | 'preliminary' | 'final' | 'amended' | 'corrected' | 'appended' | 'cancelled' | 'entered-in-error' | 'unknown'
  code: CodeableConcept
  subject?: Reference
  effectiveDateTime?: string
  issued?: string
  performer?: Reference[]
  /** Who reviewed and interpreted the results. Missing means no clinician has reviewed it yet. */
  resultsInterpreter?: Reference[]
  result?: Reference[]
  conclusion?: string
}

export type Resource = Observation | DiagnosticReport
export interface Bundle {
  resourceType: 'Bundle'
  type: 'searchset' | 'collection'
  entry?: { fullUrl?: string; resource?: Resource }[]
}

export const LOINC = 'http://loinc.org'
export const UCUM = 'http://unitsofmeasure.org'
export const V3_INTERP = 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation'
