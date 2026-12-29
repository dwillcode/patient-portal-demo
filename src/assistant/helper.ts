/**
 * The questions the helper can answer, and the fixed rules around it.
 *
 * What someone types goes through `screen` first. Only then does the AI see
 * it, and all it may do is pick one of the answers on offer. The portal writes
 * the answer itself, from the record, so the AI can't make up a date, an
 * amount or a link. DEMO WORD LISTS: not reviewed by clinicians.
 */
import type { Lang } from '../i18n'
import { glossary } from '../i18n/glossary'
import type { Source } from './assistant'
import { plain, practiceOnly, urgent, type Urgent } from './guard'

export const ANSWERS = ['visit', 'book', 'move', 'checkin', 'results', 'refill', 'owe', 'pay', 'copy', 'who', 'write', 'interpreter', 'text'] as const
export type AnswerId = (typeof ANSWERS)[number]
export type Reply = { kind: 'answer'; id: AnswerId } | { kind: 'word'; id: string } | { kind: 'practice'; about: 'result' | 'medicine' } | { kind: 'none' }

/** The question alone: no marks around it, plain letters. */
export const asked = (s: string) => plain(s).replace(/^[¿¡\s"]+|[?!.\s"]+$/g, '')

const SMALL = "(?: (?:a|an|my|our|the|her|his|their|more|new|test|lab|blood|for|of|[a-z]+'s|un|una|mi|mis|el|la|los|las|su|sus|de))*"
const RESULTS = '(?:results?|labs?|lab work|tests?|blood ?work|resultados?(?: de (?:pruebas|laboratorio|analisis))?|analisis)'
const MEDICINES = '(?:refills?|renewals?|prescriptions?|medicines?|medications?|resurtidos?|renovacion(?:es)?|recetas?|medicinas?|medicamentos?)'
/**
 * Questions about where something is, not what it means. These two may name
 * results or medicines, which otherwise go straight to the practice, so they
 * have to match from start to end: "How are my results?" doesn't.
 */
const WHERE: [AnswerId, RegExp][] = [
  ['results', new RegExp(`^(?:where (?:are|is|do i (?:see|find)|can i (?:see|find))|how (?:do|can) i (?:see|find|view|open)|donde (?:estan|veo|encuentro|puedo ver)|como (?:veo|encuentro|puedo ver))${SMALL} ${RESULTS}$`)],
  ['refill', new RegExp(`^(?:where|how) (?:do|can) i (?:ask for|request|order|get|renew|refill)${SMALL} ${MEDICINES}$`)],
  ['refill', new RegExp(`^(?:como|donde) (?:pido|puedo pedir|solicito|puedo solicitar)${SMALL} ${MEDICINES}$`)],
]
export const whereIs = (text: string) => WHERE.find(([, r]) => r.test(asked(text)))?.[0]

/** "What does copay mean?": a word on the Glossary page, asked about in general and not about "my" anything. */
export function wordAsked(text: string, lang: Lang): string | undefined {
  const m = /^(?:what (?:does|do|is|are)|define|que (?:significa|es|son|quiere decir)) (?:(?:an?|the|una?|el|la|los|las) )?(.+?)(?: (?:means?|stands? for))?$/.exec(asked(text))
  return m ? glossary.find(g => [g[lang].term, ...(g[lang].also ?? []), g.en.term].some(w => plain(w) === m[1]))?.id : undefined
}

export type Screened = { kind: 'urgent'; what: NonNullable<Urgent> } | Reply | null
/** Runs on everything typed, before the AI. Null lets the AI see it. */
export function screen(text: string, sources: readonly Source[], lang: Lang): Screened {
  const what = urgent(text)
  if (what) return { kind: 'urgent', what }
  const word = wordAsked(text, lang)
  if (word) return { kind: 'word', id: word }
  const about = whereIs(text) ? null : practiceOnly(text, sources)
  return about ? { kind: 'practice', about } : null
}
/** Runs on what the AI picked: anything not on offer is dropped, and the helper says it has no answer. */
export const checkPick = (pick: string | null, offered: readonly AnswerId[]): Reply => {
  const id = offered.find(o => o === pick)
  return id ? { kind: 'answer', id } : { kind: 'none' }
}
