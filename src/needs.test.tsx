// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import axe from 'axe-core'
import { routes } from './App'
import { setNeeds, setSharing, setWritten } from './choices'
import { appointments } from './data/patient'
import { interpreterKey, needsFor, sameNeeds, tidyNeeds } from './needs'
import { audit } from './security/audit'
import { $, chooseLanguage, click, go, mount, openRecord, setValue, signIn, until, wait, logDone } from './test-helpers'

const [a1, a2] = appointments
const q = (s: string) => $().querySelector<HTMLElement>(s)
const card = (id: string) => q(`[data-item="${id}"]`)!.closest('li')!
const start = async (who: 'single' | 'caregiver' | 'parent' | 'sharing' = 'single') => { await mount(); await signIn(who) }
const field = (name: string) => q(`#main input[name="${name}"]`) as HTMLInputElement

describe('rules', () => {
  it('lets a visit follow the saved needs until it has its own, even an empty set', () => {
    expect(needsFor(a1, { sign: 'asl', captions: true })).toEqual({ sign: 'asl' })
    expect(needsFor(a2, { sign: 'asl', captions: true })).toEqual({ sign: 'asl', captions: true })
    expect(needsFor({ ...a1, accommodations: {} }, { sign: 'asl' })).toEqual({})
    expect(sameNeeds({ other: ' x ', largePrint: false }, { other: 'x' })).toBe(true)
    expect(tidyNeeds({ other: '  ', textOnly: false })).toEqual({})
  })
  it('asks again when the time or the language changes', () => {
    const k = interpreterKey(a1, 'spoken', { spoken: 'es' })
    expect(interpreterKey({ ...a1, start: '2027-01-05T08:30' }, 'spoken', { spoken: 'es' })).not.toBe(k)
    expect(interpreterKey(a1, 'spoken', { spoken: 'vi' })).not.toBe(k)
  })
})

describe('saved communication needs', () => {
  it('is entered once, then shows on every visit, in booking and in check-in, and the log never says what it is', async () => {
    await start(); await go('choices/needs')
    expect(document.activeElement!.textContent).toBe('Communication needs')
    const toasts = () => [...$().querySelectorAll('.toast')].filter(x => x.textContent === 'Communication needs saved.').length
    await click(field('acc-sign')); await click(field('acc-print')); await click(field('acc-captions'))
    await until(() => toasts() === 1)
    await setValue(field('acc-other'), 'SECRET-NOTE')
    await go('appointments')
    for (const id of ['a1', 'a2']) expect(card(id).textContent, id).toContain('Sign language interpreter: American Sign Language (ASL)')
    expect(card('a1').querySelector('.acc')!.textContent).not.toContain('Live captions')
    expect(card('a2').querySelector('.acc')!.textContent).toContain('Live captions')
    await go('appointments/new')
    expect(field('acc-sign').checked).toBe(true)
    expect(field('acc-other').value).toBe('SECRET-NOTE')
    await go('appointments/checkin-a1')
    expect(q('.checkin')!.textContent).toContain('Large print')
    await until(() => audit.list().some(e => e.action === 'NEEDS_CHANGED'))
    await logDone()
    expect(JSON.stringify(audit.list())).not.toMatch(/SECRET-NOTE|asl/)
  })
  it('can be changed for one visit without changing the saved needs', async () => {
    await start(); await act(async () => { setNeeds('jordan', { sign: 'asl' }) }); await go('appointments/new')
    await click(field('acc-sign'))
    const form = q('form.card.form') as HTMLFormElement
    await click(form.querySelector('input[name=slot]')); await act(async () => { form.requestSubmit(); await wait(20) })
    const added = [...$().querySelectorAll('.appt')].filter(l => !l.contains(q('[data-item=a1]')) && !l.contains(q('[data-item=a2]')))
    expect(added).toHaveLength(1)
    expect(added[0].querySelector('[data-interpreter]')).toBeNull()
    expect(card('a1').querySelector('[data-interpreter=sign]')).not.toBeNull()
  })
  it('shows an interpreter as requested, then confirmed, and moves focus to the answer', async () => {
    await start(); await act(async () => { setNeeds('jordan', { sign: 'asl' }) }); await go('appointments')
    const box = () => card('a1').querySelector<HTMLElement>('[data-interpreter=sign]')!
    expect(box().textContent).toContain('requested')
    expect(box().parentElement!.querySelector('a[href="#messages/new-okafor"]')!.textContent).toMatch(/^Message Dr\. Amara Okafor: Diabetes follow-up, .*January 8/)
    await click(box().querySelector('button'))
    expect(box().textContent).toContain('Riley Quinn')
    expect(document.activeElement).toBe(box().querySelector('p'))
    expect(card('a2').querySelector<HTMLElement>('[data-interpreter=sign]')!.dataset.confirmed).toBe('false')
  })
})

describe('no phone calls', () => {
  it('puts texting first, fills in booking, and signs messages', async () => {
    await start(); await go('choices/needs')
    await click(q('input[name=written][value=only]'))
    const foot = [...$().querySelectorAll('.reach-foot a')].map(a => a.getAttribute('href')!)
    expect(foot.indexOf('sms:5550104401')).toBeLessThan(foot.indexOf('tel:5550104400'))
    await go('appointments/new'); expect(field('acc-text').checked).toBe(true)
    await go('messages/new-okafor')
    await setValue(q('#main form input:not([type=file])') as HTMLInputElement, 'Hello')
    await act(async () => {
      const el = q('#main form textarea') as HTMLTextAreaElement
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, 'A question about my visit'); el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => { (q('#main form') as HTMLFormElement).requestSubmit(); await wait(20) })
    expect(q('#main')!.textContent).toContain('Please contact me by text or secure message only, not by phone.')
  })
  it('belongs to the person, and help at visits to the record', async () => {
    await start('caregiver'); await act(async () => { setWritten('usr-marcus', true); setNeeds('evelyn', { spoken: 'vi' }) })
    await go('appointments'); expect(q('[data-interpreter]')).toBeNull()
    await openRecord('evelyn'); await go('appointments')
    expect(card('eb1').textContent).toContain('Vietnamese')
    await go('choices/needs'); expect((q('input[name=written][value=only]') as HTMLInputElement).checked).toBe(true)
  })
  it('keeps visit needs from a caregiver who can’t see visits', async () => {
    await start('caregiver'); await act(async () => { setNeeds('evelyn', { spoken: 'vi' }); setSharing('evelyn', 'usr-marcus', { hidden: ['appointments'] }) })
    await openRecord('evelyn'); await go('choices/needs')
    expect(q('[data-item=needs]')).not.toBeNull()
    expect(q('#main')!.textContent).not.toMatch(/Vietnamese|Help at visits/)
  })
  for (const who of ['single', 'caregiver', 'parent'] as const) it(`never leaves a call as the only way to reach the clinic: ${who}`, async () => {
    await start(who)
    for (const r of [...routes.map(x => x.id), 'appointments/new', 'billing/pay', 'billing/estimate', 'appointments/summary-a3', 'appointments/prep-a1', 'appointments/video-a2']) {
      await go(r)
      expect(q('.reach-foot a[href^="sms:"]'), r).not.toBeNull()
      for (const a of $().querySelectorAll('#main a[href="tel:5550104400"]')) expect(a.closest('.reach, .contact, .urgent')?.querySelector('a[href^="sms:"]'), `${r}: ${a.textContent}`).toBeTruthy()
    }
  }, 30_000)
  it('works in Spanish with no accessibility problems', async () => {
    await start(); await act(async () => { setNeeds('jordan', { sign: 'asl', spoken: 'es' }) }); await chooseLanguage('es')
    for (const r of ['choices/needs', 'appointments']) {
      await go(r)
      const res = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'], rules: { 'color-contrast': { enabled: false } } })
      expect(res.violations.map(v => `${r} ${v.id}: ${v.nodes[0].html.slice(0, 120)}`)).toEqual([])
    }
    expect(card('a1').textContent).toContain('Intérprete de lengua de señas: solicitado.')
  })
})
