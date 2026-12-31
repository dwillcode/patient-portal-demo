// @vitest-environment jsdom
/** Lucas, 15, signs in himself and decides which private parts his mother can see. */
import { describe, expect, it } from 'vitest'
import axe from 'axe-core'
import { $, byText, chooseLanguage, click, go, logDone, mount, openRecord, signIn, until } from './test-helpers'
import { audit } from './security/audit'
import { effective, setSharing, sharingOf, TEEN_PARTS, wholeCare } from './choices'
import { canOpen, personaById, records, type Section } from './data/households'
import { fhirFile, PARTS, partsFor } from './portable'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const main = () => q('main')!.textContent!
const share = (s: string) => q(`input[name=share-usr-alicia-${s}]`) as HTMLInputElement
const out = () => click(byText('button', 'Sign out'))
/** Words found only in each private part, and in what is never shared. */
const PRIVATE: Record<(typeof TEEN_PARTS)[number], RegExp> = { messages: /alone at my physical|nervous before games/, results: /Hemoglobin|low iron/, medications: /Adapalene/ }
const NEVER = /strep|sore throat|112\/68|Acne on|acne on/i
const PAGES: Section[] = ['home', 'appointments', 'messages', 'care-team', 'results', 'medications', 'billing', 'record', 'choices', 'helper', 'security']
const ADDRESSES = [...PAGES, 'home?for=alicia', 'messages/lt1?for=lucas', 'results/lc-dr-hgb?for=lucas', 'appointments/summary-lm0?for=lucas', 'appointments/checkin-lm1?for=lucas', 'appointments/prep-lm1?for=lucas', 'record/download?for=lucas', 'record/share?for=lucas']
/** Everything Alicia can read by opening every page of Lucas's record. */
async function everywhere() {
  let text = ''
  for (const h of ADDRESSES) { await go(h); text += `\n${h}: ${main()}` }
  return text
}
const alicias = (shared: readonly string[]) => sharingOf({ timing: {}, remind: {}, pharmacy: {}, ownPharmacies: {}, needs: {}, written: {}, sharing: { 'lucas/usr-alicia': { hidden: TEEN_PARTS.filter(p => !shared.includes(p)), stopped: false } } }, 'lucas', 'usr-alicia')

describe("a teen's own account", () => {
  it('sits next to his mother on the sign-in page, as Evelyn does next to Marcus', async () => {
    await mount()
    expect([...$().querySelectorAll('[data-persona]')].map(b => (b as HTMLElement).dataset.persona)).toEqual(['parent', 'teen', 'coparent', 'caregiver', 'sharing', 'single'])
  })

  it('opens everything of his own, and says who gets the bills', async () => {
    await mount(); await signIn('teen')
    expect(main()).toContain('Your sports physical is on January 13')
    const seen = await (async () => { let s = ''; for (const h of PAGES) { await go(h); s += main() } return s })()
    for (const r of Object.values(PRIVATE)) expect(seen).toMatch(r)
    expect(seen).toContain('Your bills go to Alicia Moreno')
    await go('appointments/summary-lm0'); expect(main()).toMatch(NEVER)
    await go('appointments/checkin-lm1'); expect(q('.checkin')).not.toBeNull()
  })

  it('starts with every switch off, never offers the parts the clinic keeps open, and logs each change', async () => {
    await mount(); await signIn('teen'); await go('choices')
    expect([...$().querySelectorAll('input[name^="share-"]')].map(i => (i as HTMLInputElement).name)).toEqual(['usr-alicia', 'usr-daniel'].flatMap(u => TEEN_PARTS.map(p => `share-${u}-${p}`)))
    for (const p of TEEN_PARTS) expect(share(p).checked).toBe(false)
    expect(byText('button', 'Stop all sharing')).toBeUndefined()
    expect(main()).toContain('your parents can always see your visits, bills and immunizations')
    await click(share('results')); expect(share('results').checked).toBe(true); expect(share('messages').checked).toBe(false)
    await click(share('results')); expect(share('results').checked).toBe(false)
    await logDone()
    const made = audit.list().filter(e => e.action === 'SHARING_CHANGED').map(e => e.resource).slice(-2)
    expect(made).toEqual(['Patient/lucas/sharing/usr-alicia/results-on', 'Patient/lucas/sharing/usr-alicia/results-off'])
    expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
    await chooseLanguage('es'); expect(main()).toContain('Compartir con Alicia Moreno')
  })
})

describe('what Alicia can see', () => {
  it('shows nothing private on any page until Lucas shares it', async () => {
    await mount(); await signIn('parent'); await openRecord('lucas')
    const text = await everywhere()
    for (const r of [...Object.values(PRIVATE), NEVER]) expect(text).not.toMatch(r)
  }, 20_000)

  it.each(TEEN_PARTS)('shows only %s when that is all he shares', async part => {
    await mount(); setSharing('lucas', 'usr-alicia', { hidden: TEEN_PARTS.filter(p => p !== part) })
    await signIn('parent')
    const card = q('.family-card[data-record=lucas]')!.textContent!
    expect(card).toContain('Lucas chose to share with you'); expect(card).toContain('Still private between Lucas and the care team')
    await openRecord('lucas')
    const text = await everywhere()
    for (const p of TEEN_PARTS) p === part ? expect(text).toMatch(PRIVATE[p]) : expect(text).not.toMatch(PRIVATE[p])
    expect(text).not.toMatch(NEVER)
    await go('choices?for=lucas'); expect(q('input[name^="share-"]')).toBeNull()
  }, 20_000)

  it('follows a choice made in his own account, after signing out', async () => {
    await mount(); await signIn('teen'); await go('choices'); await click(share('messages')); await out()
    await signIn('parent'); await go('messages/lt1?for=lucas'); await until(() => PRIVATE.messages.test(main()))
    expect(main()).toMatch(PRIVATE.messages)
    // He wrote it himself, so it isn't signed by her.
    expect(main()).not.toContain('Alicia Moreno for Lucas')
  })

  it('keeps summaries, conditions and vitals out of any copy, even with all three shared', () => {
    const s = alicias(TEEN_PARTS); expect(s.hidden).toEqual([])
    setSharing('lucas', 'usr-alicia', { hidden: [] })
    const a = { ...personaById('parent').access.find(x => x.recordId === 'lucas')!, shared: [...TEEN_PARTS] }
    expect(TEEN_PARTS.every(p => canOpen(a, p))).toBe(true); expect(wholeCare(a)).toBe(false)
    expect(partsFor(a)).toEqual(['about', 'medications', 'immunizations', 'results'])
    const file = JSON.stringify(fhirFile(records.lucas, records.lucas.appointments, a, [...PARTS]))
    expect(file).not.toMatch(/"Condition"|Encounter|DocumentReference|strep/)
  })

  it('leaves her other records and Marcus as they were', () => {
    const none = { timing: {}, remind: {}, pharmacy: {}, ownPharmacies: {}, needs: {}, written: {}, sharing: {} }
    for (const id of ['parent', 'caregiver']) expect(effective(personaById(id), none).access).toEqual(personaById(id).access)
  })
})
