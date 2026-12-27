import { tr } from '../i18n'
import { num as fmtNum } from '../lib'
import { LOINC, V3_INTERP, type Bundle, type DiagnosticReport, type Observation } from './types'

export type Flag = 'high' | 'low' | 'normal' | 'unknown'

/** A lab result flattened from an Observation, ready to show a patient. */
export interface LabResult {
  id: string
  loinc: string
  name: string
  value: number
  unit: string
  low?: number
  high?: number
  flag: Flag
  date: string // YYYY-MM-DD, local to the lab
}

export interface ReportView {
  id: string
  name: string
  date: string
  reviewedBy?: string
  conclusion?: string
  results: LabResult[]
}

const SHOWN_STATUSES = new Set(['final', 'amended', 'corrected'])

/** UCUM codes that read badly as text. */
const UNIT_LABEL: Record<string, string> = { 'mL/min/{1.73_m2}': 'mL/min/1.73m²' }

function flagFrom(value: number, low?: number, high?: number, interp?: string): Flag {
  if (high !== undefined && value > high) return 'high'
  if (low !== undefined && value < low) return 'low'
  if (low !== undefined || high !== undefined) return 'normal'
  if (interp === 'H' || interp === 'HH') return 'high'
  if (interp === 'L' || interp === 'LL') return 'low'
  if (interp === 'N') return 'normal'
  return 'unknown'
}

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined)

/**
 * Reads one Observation defensively: anything that isn't a final numeric
 * LOINC result comes back as null and isn't shown, rather than shown wrong.
 */
export function toLabResult(o: Observation): LabResult | null {
  if (o?.resourceType !== 'Observation' || !SHOWN_STATUSES.has(o.status)) return null
  const coding = o.code?.coding?.find(c => c.system === LOINC && c.code)
  const value = num(o.valueQuantity?.value)
  if (!coding?.code || value === undefined) return null
  const range = o.referenceRange?.[0]
  const low = num(range?.low?.value), high = num(range?.high?.value)
  const interp = o.interpretation?.flatMap(i => i.coding ?? []).find(c => c.system === V3_INTERP)?.code
  const rawUnit = String(o.valueQuantity?.unit ?? o.valueQuantity?.code ?? '')
  const date = String(o.effectiveDateTime ?? o.issued ?? '').slice(0, 10)
  return {
    id: o.id,
    loinc: coding.code,
    name: String(o.code.text ?? coding.display ?? coding.code),
    value,
    unit: UNIT_LABEL[rawUnit] ?? rawUnit,
    low, high,
    flag: flagFrom(value, low, high, interp),
    date,
  }
}

/** Splits a Bundle into reports with their resolved results, newest first. */
export function readBundle(bundle: Bundle): { reports: ReportView[]; observations: LabResult[] } {
  const resources = (bundle.entry ?? []).map(e => e.resource).filter(Boolean)
  const obsById = new Map<string, LabResult>()
  for (const r of resources) {
    if (r?.resourceType !== 'Observation') continue
    const lr = toLabResult(r)
    if (lr) obsById.set(r.id, lr)
  }
  const reports = resources
    .filter((r): r is DiagnosticReport => r?.resourceType === 'DiagnosticReport' && SHOWN_STATUSES.has(r.status))
    .map(r => ({
      id: r.id,
      name: String(r.code?.text ?? r.code?.coding?.[0]?.display ?? 'Lab report'),
      date: String(r.effectiveDateTime ?? r.issued ?? '').slice(0, 10),
      reviewedBy: r.resultsInterpreter?.[0]?.display,
      conclusion: r.conclusion,
      results: (r.result ?? [])
        .map(ref => obsById.get(String(ref.reference ?? '').replace(/^Observation\//, '')))
        .filter((x): x is LabResult => !!x),
    }))
    .filter(r => r.results.length > 0)
    .sort((a, b) => b.date.localeCompare(a.date))
  return { reports, observations: [...obsById.values()] }
}

/** One test's history for a trend chart, oldest first. */
export function trendFor(observations: LabResult[], loinc: string) {
  return observations
    .filter(o => o.loinc === loinc)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(o => ({ date: o.date.slice(0, 7), value: o.value }))
}

export function rangeText(r: Pick<LabResult, 'low' | 'high' | 'unit'>): string {
  const t = tr().results
  const u = r.unit ?? ''
  if (r.low !== undefined && r.high !== undefined) return t.between(fmtNum(r.low), fmtNum(r.high), u)
  if (r.high !== undefined) return t.orLower(fmtNum(r.high), u)
  if (r.low !== undefined) return t.orHigher(fmtNum(r.low), u)
  return t.noRangeGiven
}
