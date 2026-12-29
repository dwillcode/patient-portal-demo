/**
 * SIMULATED AI. Every reply below was written by hand for the made-up
 * patients. No AI service is called and nothing leaves the page.
 */
import { plain } from './guard'
import { asked, whereIs, type AnswerId } from './helper'
import type { Assistant, FollowUpQuestion, RawLine } from './assistant'

type Script = { lines: RawLine[]; concerns: { text: { en: string; es: string }; reply: FollowUpQuestion }[] }

const since = (en: string, es: string): FollowUpQuestion => ({
  ask: { en: 'When did it start?', es: '¿Cuándo empezó?' },
  options: [
    { label: { en: 'This week', es: 'Esta semana' }, line: { en: `${en}. It started this week.`, es: `${es}. Empezó esta semana.` } },
    { label: { en: 'A few weeks ago', es: 'Hace unas semanas' }, line: { en: `${en}. It started a few weeks ago.`, es: `${es}. Empezó hace unas semanas.` } },
    { label: { en: 'More than a month ago', es: 'Hace más de un mes' }, line: { en: `${en}. It started more than a month ago.`, es: `${es}. Empezó hace más de un mes.` } },
  ],
})
/** The portal writes result lines itself, from the record, so the AI's words for them are never used. */
const result = (id: string): RawLine => ({ source: `Observation/${id}`, section: 'results', text: { en: '', es: '' } })

const scripts: Record<string, Script> = {
  a1: {
    lines: [
      result('obs-a1c-2026-12'),
      { source: 'message/t1', section: 'talk', text: { en: 'Talk about the metformin dose. Dr. Okafor offered to go over it at this visit.', es: 'Hablar de la dosis de metformina. La Dra. Okafor ofreció revisarla en esta cita.' } },
      { source: 'medication/rx2', section: 'talk', text: { en: 'Lisinopril has no refills left. Ask about a renewal.', es: 'A lisinopril no le quedan resurtidos. Preguntar por una renovación.' } },
      { source: 'reminder/0', section: 'due', text: { en: 'Diabetic eye exam: overdue since November.', es: 'Examen de la vista por diabetes: atrasado desde noviembre.' } },
      { source: 'reminder/1', section: 'due', text: { en: 'Urine albumin test: due at this visit.', es: 'Prueba de albúmina en orina: toca en esta cita.' } },
      { source: 'visit/a1', section: 'before', text: { en: 'Fast for 8 hours before the lab draw.', es: 'No comer durante 8 horas antes del análisis de sangre.' } },
    ],
    concerns: [
      { text: { en: "I've been dizzy in the mornings", es: 'Tengo mareos por las mañanas' }, reply: since('Dizzy in the mornings', 'Mareos por las mañanas') },
      { text: { en: "I'm not sleeping well", es: 'No duermo bien' }, reply: since('Not sleeping well', 'No duerme bien') },
    ],
  },
  eb1: {
    lines: [
      result('ev-tsh-2026-12'),
      result('ev-hgb-2026-12'),
      { source: 'message/et1', section: 'talk', text: { en: 'When to take the thyroid pill. The nurse said Dr. Okafor will go over it at this visit.', es: 'A qué hora tomar la pastilla de la tiroides. La enfermera dijo que la Dra. Okafor lo hablará en esta cita.' } },
      { source: 'medication/erx3', section: 'talk', text: { en: 'Alendronate has no refills left. Ask about a renewal.', es: 'A alendronato no le quedan resurtidos. Preguntar por una renovación.' } },
      { source: 'reminder/0', section: 'due', text: { en: 'Bone density scan: due by March 2027.', es: 'Densitometría ósea: vence en marzo de 2027.' } },
      { source: 'visit/eb1', section: 'before', text: { en: 'Bring all medicine bottles, including vitamins.', es: 'Llevar todos los frascos de medicamentos, incluidas las vitaminas.' } },
    ],
    concerns: [
      { text: { en: 'She seems more tired than usual', es: 'Parece más cansada de lo normal' }, reply: since('More tired than usual', 'Más cansancio de lo normal') },
      { text: { en: "She's worried about falling", es: 'Le preocupa caerse' }, reply: since('Worried about falling', 'Le preocupa caerse') },
    ],
  },
}

/** Visits the demo has replies for. */
export const canPrepare = (visitId: string) => visitId in scripts
/** Concerns to offer as examples. */
export const examples = (visitId: string) => scripts[visitId]?.concerns.map(c => c.text) ?? []

/** A made-up line, as a real AI can produce: the medicine isn't in the record. */
export const mistake: RawLine = {
  source: 'medication/rx-warfarin', section: 'talk',
  text: { en: 'Ask about the warfarin dose.', es: 'Preguntar por la dosis de warfarina.' },
}

/** Stands in for a model reading the question. The first match wins, so the narrower ones come first. */
const PICKS: [AnswerId, RegExp][] = [
  ['interpreter', /\b(interpreters?|sign language|captions?|interpretes?|lengua de senas|subtitulos)\b/],
  ['checkin', /\bcheck(ing)?[- ]?in\b.*(online|visit|appointment)|^(how|when|where|can) .*\bcheck[- ]?in$|registr(o|ar|arme) .*(en linea|cita)|registrarme$/],
  ['move', /\b(move|cancel|reschedule|change|cambio|cambiar|cancelar|cancelo|reprogramar|mover)\b.*\b(visit|appointment|cita)/],
  ['book', /\b(book|schedule|make|pido|pedir|programar|agendar|sacar)\b.*\b(visit|appointment|cita)/],
  ['visit', /\b(when|what time|what day|cuando|a que hora)\b.*\b(visit|appointment|cita)|\bnext (visit|appointment)\b|\bproxima cita\b/],
  ['who', /\bwho (can|could|has|is able) .*(see|open|view|access)|\bquien(es)? (puede|pueden) (ver|abrir)/],
  ['copy', /\b(download|print|copy|descargar|imprimir|copia)\b.*\b(record|records|summary|history|expediente|historial|resumen)/],
  ['pay', /^(how|where|can) .*\bpay\b|\bpayment plan|^(como|donde|puedo) .*\b(pago|pagar)\b|plan de pagos/],
  ['owe', /\b(owe|balance|debo|saldo)\b/],
  ['text', /\b(text|letters|font|words)\b.*\b(big|bigger|large|larger|size)|\b(big|bigger|larger|increase)\b.*\b(text|letters|font|words)|\bdark mode\b|\b(letra|texto)\b.*\b(grande|tamano)|\b(mas grande|agrandar|aumentar)\b.*\b(letra|texto)\b|\bmodo oscuro\b/],
  ['write', /^(how|where|can) .*\b(message|write to|contact|email)\b|^(como|donde|puedo) .*\b(mensaje|escrib\w*|contact\w*)\b/],
]

export const simulatedAssistant: Assistant = {
  async pick(question) { const s = asked(question); return whereIs(s) ?? PICKS.find(([, r]) => r.test(s))?.[0] ?? null },
  async draft(visitId) { return scripts[visitId]?.lines ?? [] },
  async followUp(visitId, concern) {
    const said = plain(concern).replace(/[.!]+$/, '')
    return scripts[visitId]?.concerns.find(c => Object.values(c.text).some(x => plain(x) === said))?.reply ?? null
  },
}
