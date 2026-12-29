/**
 * The chosen parts of a record as plain text: no layout, one thing to a line,
 * and a blank line before each heading, so a braille display, a screen reader
 * or any text editor can take it. It asks `allowed` like the page and the FHIR
 * file do, so it can't hold more than the account can see.
 */
import type { Access, RecordData } from './data/households'
import { providers, type Appointment } from './data/patient'
import { testName } from './fhir/explain'
import { rangeText, type LabResult } from './fhir/results'
import { td, type Dict } from './i18n'
import { fmtDate, num } from './lib'
import { allowed, pastVisits, type Part } from './portable'

export function plainText({ data, access, parts, appointments, observations, practice, t }: {
  data: RecordData; access: Access; parts: Part[]; appointments: Appointment[]; observations: LabResult[]; practice: { name: string; phone: string }; t: Dict
}): string {
  const x = t.take, r = t.record, s = t.summary, p = data.patient, sum = data.summary
  const list = (items: string[], none: string = r.noneOnFile) => (items.length ? items.map(i => `- ${i.trim()}`) : [none])
  const body: Record<Part, () => string[]> = {
    about: () => [`${r.mrn}: ${p.mrn}`, `${r.phone}: ${p.phone}`, `${r.address}: ${p.address}`, `${r.pcp}: ${p.pcp}`],
    allergies: () => list(sum.allergies.map(a => `${td(a.name)}: ${td(a.reaction)}, ${td(a.severity).toLowerCase()}`), r.noAllergies),
    conditions: () => list(sum.conditions.map(td)),
    medications: () => list(data.medications.map(m => `${m.name}, ${td(m.dose)}. ${td(m.directions)}`)),
    immunizations: () => list(sum.immunizations.map(i => `${td(i.name)}, ${fmtDate(i.date)}`)),
    vitals: () => list(sum.vitals.map(v => `${td(v.label)}: ${v.value} ${v.unit === 'in' ? x.inches : v.unit}`.trim() + `, ${fmtDate(v.date)}`)),
    results: () => list([...observations].sort((a, b) => b.date.localeCompare(a.date)).map(o => `${testName(o)}: ${num(o.value)} ${o.unit}, ${fmtDate(o.date)}. ${x.flag[o.flag]} ${rangeText(o)}`)),
    visits: () => {
      const visits = pastVisits(appointments)
      return visits.length ? visits.flatMap(({ visit, summary }, i) => [
        ...(i ? [''] : []),
        `${td(visit.type)}, ${fmtDate(visit.start.slice(0, 10))}, ${providers.find(d => d.id === visit.providerId)!.name}`,
        `${s.why}: ${td(summary.why)}`,
        `${s.decided}:`, ...list(summary.decided.map(td)),
        `${s.steps}:`, ...list(summary.steps.map(i => td(i.text))),
        // The doctor's own words, which stay in English.
        `${s.note}:`, ...list(summary.note.map(([part, text]) => `${part}: ${text}`)),
      ]) : [r.noneOnFile]
    },
  }
  return [
    x.printTitle, `${practice.name}, ${practice.phone}`, s.demo, '', `${p.name}, ${t.dob(fmtDate(p.dob))}`,
    ...allowed(access, parts).flatMap(k => ['', x.parts[k].toUpperCase(), ...body[k]()]), '',
  ].join('\r\n')
}
