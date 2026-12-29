/**
 * Communication needs, saved once on Your choices and used everywhere.
 *
 * Help at visits belongs to the patient's record. How to be contacted belongs
 * to whoever is signed in, because the person the clinic calls may be a deaf
 * parent or caregiver. A visit follows the saved needs until someone changes
 * them for that visit, and then keeps its own.
 */
import type { Accommodations, Appointment } from './data/patient'
import type { Dict } from './i18n'

type Mode = Appointment['mode']
/** Only what's filled in, in one order, so two sets can be compared. Captions are for video visits. */
export function tidyNeeds(a: Accommodations, mode?: Mode): Accommodations {
  const out: Accommodations = {}
  if (a.sign) out.sign = a.sign
  if (a.spoken) out.spoken = a.spoken
  if (a.captions && mode !== 'In person') out.captions = true
  if (a.largePrint) out.largePrint = true
  if (a.textOnly) out.textOnly = true
  if (a.other?.trim()) out.other = a.other.trim()
  return out
}
export const sameNeeds = (a: Accommodations, b: Accommodations) => JSON.stringify(tidyNeeds(a)) === JSON.stringify(tidyNeeds(b))
/** What a visit needs: its own answers if it has any, even "nothing", or else the saved ones. */
export const needsFor = (visit: Appointment, saved: Accommodations): Accommodations => tidyNeeds(visit.accommodations ?? saved, visit.mode)

export type Interpreter = 'sign' | 'spoken'
/** A confirmation is for one interpreter at one time, so moving the visit or changing the language asks again. */
export const interpreterKey = (visit: Appointment, kind: Interpreter, a: Accommodations) => `${visit.id}/${visit.start}/${kind}/${a[kind]}`

/** "Sign language interpreter: ASL, Live captions, …" */
export function needsList(a: Accommodations | undefined, t: Dict): string[] {
  if (!a) return []
  const x = t.accommodations
  return [
    a.sign && `${x.sign}: ${x.signOpts[a.sign]}`,
    a.spoken && `${x.spoken}: ${x.spokenOpts[a.spoken] ?? a.spoken}`,
    a.captions && x.captionsShort,
    a.largePrint && x.largePrintShort,
    a.textOnly && x.textOnlyShort,
    a.other,
  ].filter((v): v is string => !!v)
}
