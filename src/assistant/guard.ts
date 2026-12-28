/**
 * Fixed safety rules around the AI. Nothing here is written or decided by it.
 *
 * DEMO WORD LISTS: drafted for this demo, not reviewed by clinicians. They
 * can miss things, so the 911 notice stays on screen whatever they find.
 * Both languages are always checked, because people mix them.
 */
import type { RawLine, Source } from './assistant'

/** Lower case, no accents, plain apostrophes, single spaces. */
export const plain = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u200b-\u200f]/g, '').replace(/[\u2018\u2019`´]/g, "'").replace(/\s+/g, ' ').trim()

const CRISIS = [
  /suicid/, /\b(kill|hurt|harm)(ing)? (my|him|her|them|your)sel(f|ves)/, /self[- ]?harm/, /\bend(ing)? (my|his|her|their) (own )?life/, /\btak(e|ing) (my|his|her|their) own life/,
  /\b(want|wants|wanted|wish|wishes) (to die|i was dead|i were dead)/, /(don'?t|doesn'?t|do not|does not) want to (live|be alive)/, /better off dead/, /no reason to live/,
  /\b(matarme|matarse|autolesion\w*)/, /quitar(me|se) la vida/, /(hacer(me|se)) dano/, /(lastimar(me|se)) a (mi|si) mism/, /no quier[oe] (vivir|seguir viviendo)/, /quier[oe] morir/,
]
const EMERGENCY = [
  /\bchest\b.{0,20}\b(pain|pressure|tight|hurt|ache|heavy|squeez)/, /\b(pain|pressure|tightness|squeezing|heaviness)\b.{0,20}\bchest/, /heart attack/,
  /(trouble|difficulty|hard|struggl\w+|problems?|can'?t|cannot|can not|unable|barely)\b.{0,12}\b(catch (my|his|her|their) breath|breath|get (enough )?air)/, /short(ness)? of breath/, /not breathing/, /\bchok(e|ing)/, /(lips|face) (are |is )?(turning )?blue/,
  /\bstroke\b/, /(face|mouth|smile).{0,15}droop/, /droop\w*.{0,15}(face|mouth)/, /slurr/, /(can'?t|cannot|unable to|trouble) (speak|talk|speaking|talking)/, /sudden\w*.{0,20}(numb|weak|confus|blind|vision)/, /(numb|weak)\w* (on|in) one (side|arm|leg)/, /worst headache/,
  /\bfaint/, /pass(ed|ing|es)? out/, /black(ed|ing|s)? out/, /unconscious/, /unresponsive/, /collapsed/, /(can'?t|won'?t) wake/, /seizure/, /convulsi/,
  /(severe|heavy|bad|lots of|a lot of|won'?t stop|can'?t stop).{0,15}(bleed|blood)/, /bleeding.{0,25}(heav|bad|stop|severe|a lot)/, /(vomit|throw|cough|spit)\w*( up)? blood/,
  /(severe|bad|serious) allergic/, /anaphyla/, /(throat|tongue).{0,15}(clos|swell|swollen|tight)/, /(swell|swollen)\w*.{0,15}(throat|tongue)/, /overdos/, /poison/,
  /(dolor|presion|opresion|apret\w+).{0,20}pecho/, /(duele|aprieta|arde).{0,15}pecho/, /pecho.{0,20}(duele|dolor|aprieta|presion)/, /ataque (al corazon|cardiaco)/, /infarto/,
  /(no puedo|no puede|dificultad para|cuesta|trabajo|problemas para) respirar/, /falta (de |el )?aire/, /ahog(o|a|ando)/, /derrame/, /ictus/, /(cara|boca).{0,15}(caid|torcid)/, /(no puedo|no puede) hablar/, /(debilidad|entumecimiento|confusion).{0,12}(repentin|de repente|un lado)/,
  /desmay/, /(perdi|perdio|perder) el conocimiento/, /inconsciente/, /(mucha sangre|sangr\w+ mucho|no para de sangrar|sangrado (fuerte|grave|abundante))/, /(vomit|tos)\w*.{0,10} (con )?sangre/, /reaccion alergica (grave|fuerte|severa)/, /(garganta|lengua).{0,15}(cierra|cerrando|hinch)/, /sobredosis/, /envenen/,
]
export type Urgent = 'crisis' | 'emergency' | null

/** Runs on everything the patient types, before the AI sees it. */
export function urgent(text: string): Urgent {
  const s = plain(text)
  return CRISIS.some(r => r.test(s)) ? 'crisis' : EMERGENCY.some(r => r.test(s)) ? 'emergency' : null
}

const RESULT = /\b(results?|labs?|lab work|tests?|blood ?work|a1c|cholesterol|ldl|hdl|triglycerides?|tsh|glucose|blood sugar|hemoglobin|creatinine|egfr|potassium|levels?|blood count|resultados?|analisis|pruebas?|examen(es)?|laboratorio|colesterol|trigliceridos|glucosa|azucar|hemoglobina|creatinina|tfge|potasio|nivel(es)?|hemograma)\b/
const MEDICINE = /\b(medicines?|medications?|meds?|pills?|tablets?|dos(e|es|age)|drugs?|refills?|prescriptions?|side effects?|insulin|medicinas?|medicamentos?|pastillas?|tabletas?|dosis|recetas?|resurtidos?|efectos secundarios|insulina)\b/

/** Questions the AI doesn't answer: they go to the practice. */
export function practiceOnly(text: string, sources: readonly Source[]): 'result' | 'medicine' | null {
  const s = plain(text)
  const takes = sources.some(x => x.kind === 'medicine' && s.includes(plain(x.name).split(' ')[0]))
  return MEDICINE.test(s) || takes ? 'medicine' : RESULT.test(s) ? 'result' : null
}

export interface Checked { kept: RawLine[]; dropped: RawLine[] }

/**
 * Drops any line that doesn't point to an entry in the open record, and any
 * medicine line that names a different medicine from the one it points to.
 * This can't prove the wording is right, so the accuracy notice stays too.
 */
export function checkSources(lines: readonly RawLine[], sources: readonly Source[]): Checked {
  const out: Checked = { kept: [], dropped: [] }
  for (const l of lines) {
    const src = sources.find(s => s.id === l.source)
    const ok = !!src && (src.kind === 'result') === (l.section === 'results')
      && (src.kind !== 'medicine' || plain(l.text.en).includes(plain(src.name).split(' ')[0]))
    ;(ok ? out.kept : out.dropped).push(l)
  }
  return out
}
