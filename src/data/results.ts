import { readBundle } from '../fhir/results'
import { resultsBundle } from './fhir-bundle'

/** The synthetic FHIR bundle, read once through the same parser a live FHIR feed would use. */
export const { reports, observations: labResults } = readBundle(resultsBundle)
export const A1C_LOINC = '4548-4'
