// @vitest-environment jsdom
/** Two parents with their own accounts for the same children: what each sees of the other, and what outlives a sign-out. */
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import axe from 'axe-core'
import { $, byText, chooseLanguage, click, go, mount, signIn, until } from './test-helpers'
import { contactFor, coParents, openers } from './kept'
import { personaById, records } from './data/households'
import { setSharing } from './choices'

const q = <T extends HTMLElement = HTMLElement>(s: string) => $().querySelector<T>(s)!
const main = () => q('main').textContent!
const out = async () => { await click(byText('button', 'Sign out')); await until(() => !!q('.signin')) }
const swap = async (id: 'parent' | 'coparent' | 'teen') => { await out(); await signIn(id) }
const type = (sel: string, v: string) => act(async () => {
  const el = q<HTMLTextAreaElement>(sel)
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, v)
  el.dispatchEvent(new Event('input', { bubbles: true }))
})
const book = async (reason = '') => {
  await click(q('[data-book]')); await click(q('form.form .slot input'))
  if (reason) await type('textarea[name=reason]', reason)
  await click(byText('form.form button.primary', 'Book'))
}
const write = async (text: string) => { await type('.reply textarea', text); await click(byText('.reply button', 'Send reply')) }
const acts = () => [...$().querySelectorAll('[data-act]')].map(e => e.textContent)
const PAGES = ['home', 'appointments', 'messages', 'care-team', 'results', 'medications', 'billing', 'record', 'record/download', 'choices', 'security']

describe('who can open what', () => {
  it('gives both parents the three children, and neither the other parent or the niece', () => {
    expect(openers('sofia').map(o => o.user.name)).toEqual(['Alicia Moreno', 'Daniel Moreno'])
    expect(personaById('coparent').access.map(a => a.recordId)).toEqual(['daniel', 'sofia', 'mateo', 'lucas'])
    expect(personaById('parent').access.map(a => a.recordId)).not.toContain('daniel')
    expect(coParents('sofia-c', 'usr-alicia')).toEqual([]); expect(coParents('sofia', 'usr-lucas')).toEqual([])
  })
  it.each([['parent', 'daniel'], ['coparent', 'alicia']] as const)('never shows %s the contact details of the other', async (id, other) => {
    const theirs = records[other].patient
    for (const kid of ['sofia', 'mateo', 'lucas']) expect(Object.values(contactFor(kid, personaById(id)))).not.toEqual(expect.arrayContaining([theirs.phone]))
    await mount(); await signIn(id)
    for (const kid of ['sofia', 'mateo', 'lucas']) for (const h of PAGES) {
      await go(`${h}?for=${kid}`)
      for (const b of $().querySelectorAll('main button')) if (/^Show/.test(b.textContent ?? '')) await click(b)
      // Log hashes are random, so one can hold the same four digits by chance.
      const all = document.documentElement.innerHTML.replace(/\b[0-9a-f]{8,64}\b/g, '')
      for (const secret of [theirs.phone, theirs.email, theirs.address, theirs.mrn, theirs.phone.slice(-4)]) expect(all.includes(secret), `${kid} ${h} ${secret}`).toBe(false)
    }
    await go(`home?for=${other}`); expect(main()).not.toContain(`Hello, ${theirs.preferred}`)
  }, 40_000)
  it('lists everyone who can open a child, with no way to remove anyone', async () => {
    await mount(); await signIn('coparent'); await go('choices?for=sofia')
    expect([...$().querySelectorAll('[data-who] li')].map(l => l.textContent)).toEqual(['Alicia MorenoParent or guardian', 'Daniel MorenoYou'])
    expect(q('#who-can-open').closest('.card')!.querySelector('button,input')).toBeNull(); expect(main()).toContain('court order')
    await go('record?for=lucas'); expect($().querySelectorAll('[data-who] li').length).toBe(3)
    await go('record?for=daniel'); expect(q('[data-who]')).toBeNull()
    expect(q('.id-photo .initials')!.getAttribute('aria-label')).toBe('No photo of Daniel Moreno yet')
    expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  })
})

describe('what one parent does, the other sees', () => {
  it('names who booked, moved and cancelled a visit', async () => {
    await mount(); await signIn('parent'); await go('appointments?for=sofia'); await book('School form')
    expect(acts()).toEqual(['Booked by you'])
    await swap('coparent'); await go('appointments?for=sofia')
    expect(acts()).toEqual(['Booked by Alicia Moreno']); expect(main()).toContain('School form')
    await click(byText('.appt button', 'Reschedule')); await click(q('.move input')); await click(byText('.move button', 'Move the visit'))
    await swap('parent'); await go('appointments?for=sofia'); expect(acts()).toContain('Time changed by Daniel Moreno')
    await click(byText('.appt button', 'Cancel')); await click(q('.confirm .danger'))
    await swap('coparent'); await go('appointments?for=sofia'); expect(acts()).toContain('Cancelled by Alicia Moreno')
    await chooseLanguage('es'); expect(acts()).toContain('Cancelada por Alicia Moreno')
  }, 20_000)

  it('shows who wrote a message, warns before sending, and keeps unread separate', async () => {
    await mount(); await signIn('parent'); await go('messages/st1?for=sofia')
    expect(q('[data-audience]').textContent).toBe("Daniel Moreno can also read messages in Sofia's record, including this one.")
    expect(q('.reply textarea').getAttribute('aria-describedby')).toBe('reply-readers')
    await write('Thank you. I will bring the inhaler.')
    await swap('coparent')
    const card = q('.family-card[data-record=sofia]').textContent!
    expect(card).toContain('Alicia Moreno wrote to Dr. Nina Shah')
    await go('messages/st1?for=sofia')
    expect([...$().querySelectorAll('.b-meta')].map(e => e.textContent!.split(' · ')[0])).toEqual(['Alicia Moreno for Sofia', 'Dr. Nina Shah', 'Alicia Moreno for Sofia'])
    expect($().querySelectorAll('.bubble.mine').length).toBe(0)
    await swap('parent'); await go('messages?for=sofia'); expect(q('.thread-btn.unread')).toBeNull()
  }, 20_000)

  it("asks each parent only for their own bills, and says when the other paid", async () => {
    await mount(); await signIn('parent')
    expect(q('.family-card[data-record=sofia]').textContent).not.toContain('$18')
    await go('billing?for=sofia'); expect(q('.balance').textContent).toContain('$0.00'); expect(main()).toContain('This bill goes to Daniel Moreno')
    await go('billing/pay?for=sofia'); expect(byText('main button', 'Review payment')).toBeUndefined()
    await swap('coparent')
    expect(q('.family-card[data-record=sofia]').textContent).toContain('$18.00 due'); expect(q('.family-card[data-record=mateo]').textContent).not.toContain('$30')
    await go('billing/pay?for=sofia'); await click(byText('main button', 'Review payment')); await click(byText('main button', 'Pay $18'))
    const receipt = location.hash
    await swap('parent'); await go('billing?for=sofia')
    expect(main()).toContain('Paid by Daniel Moreno'); expect(q('a[href*=receipt]')).toBeNull()
    await go(receipt.slice(1)); expect(main()).not.toContain('Receipt')
  }, 20_000)
})

describe('Lucas and his two parents', () => {
  it('shares with one parent without telling the other', async () => {
    await mount(); await signIn('teen'); await go('choices'); await click(q('input[name=share-usr-alicia-messages]'))
    expect(q<HTMLInputElement>('input[name=share-usr-daniel-messages]').checked).toBe(false)
    await swap('parent'); await go('messages/lt1?for=lucas'); expect(main()).toContain('nervous before games')
    expect(q('[data-audience]').textContent).toBe('Lucas can read this too, and chooses who else can.')
    await swap('coparent')
    let seen = ''; for (const h of [...PAGES, 'messages/lt1']) { await go(`${h}?for=lucas`); seen += document.body.textContent }
    expect(seen).not.toMatch(/nervous before games|chose to share/)
  }, 20_000)

  it('keeps what he writes when booking from both parents, though they see the visit', async () => {
    await mount(); setSharing('lucas', 'usr-alicia', { hidden: [] })
    await signIn('teen'); await go('appointments'); await click(q('[data-book]')); expect(main()).toContain('but not what you write here'); await click(byText('form.form button', 'Cancel'))
    await book('Private worry'); expect(main()).toContain('Private worry')
    for (const id of ['parent', 'coparent'] as const) {
      await swap(id); let seen = ''; for (const h of PAGES) { await go(`${h}?for=lucas`); seen += document.body.textContent }
      expect(seen).toContain('Booked by Lucas Moreno'); expect(seen).not.toContain('Private worry')
    }
  }, 30_000)
})

it('still forgets a record only one person can open', async () => {
  await mount(); await signIn('parent'); await go('appointments?for=alicia'); await book(); expect($().querySelectorAll('.appt').length).toBeGreaterThan(0)
  const n = $().querySelectorAll('.appt').length
  await swap('parent'); await go('appointments?for=alicia'); expect($().querySelectorAll('.appt').length).toBe(n - 1)
})
