import { expect, it } from 'vitest'
import { records } from './households'
import { summaries } from './summaries'

// Someone reading their record sees both, so a number in the doctor's note must match the vitals from that visit.
it('lists the vitals each doctor measured, on the day of the visit', () => {
  let checked = 0
  for (const r of Object.values(records)) for (const a of r.appointments) {
    const s = summaries[a.id]
    if (!s || s === 'hidden') continue
    const exam = s.note.find(([part]) => part === 'Exam')?.[1] ?? ''
    for (const [label, find] of [['Blood pressure', /blood pressure (\d+\/\d+)/i], ['Pulse', /pulse (\d+)/i], ['Weight', /weight (\d+) lb/i], ['Height', /height (\d+) inches/i]] as const) {
      const value = exam.match(find)?.[1]
      if (!value) continue
      checked++
      expect(r.summary.vitals, `${r.patient.id} ${a.id} ${label}`).toContainEqual(expect.objectContaining({ label, value, date: a.start.slice(0, 10) }))
    }
  }
  expect(checked).toBeGreaterThan(8)
})
