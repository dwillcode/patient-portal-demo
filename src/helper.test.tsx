// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { ANSWERS, checkPick, screen, type AnswerId } from './assistant/helper'
import { simulatedAssistant as ai } from './assistant/simulated'
import type { Source } from './assistant/assistant'
import { setSharing } from './choices'
import { PUBLISHED_KEY } from './config/live'
import { DEFAULT_CONFIG } from './config/schema'
import en from './i18n/en'
import es from './i18n/es'
import { audit } from './security/audit'
import { $, chooseLanguage, click, go, mount, openRecord, setValue, signIn, until, logDone } from './test-helpers'

const box = () => $().querySelector<HTMLInputElement>('input[name=ask]')!
const ask = async (q: string) => { await setValue(box(), q); await act(async () => { box().form!.requestSubmit() }) }
const answer = () => $().querySelector<HTMLElement>('.answer')
const offered = () => [...$().querySelectorAll<HTMLElement>('[data-ask]')].map(b => b.dataset.ask)
const med: Source[] = [{ id: 'medication/rx1', kind: 'medicine', name: 'Metformin ER' }]
const people = [{ name: 'Evelyn Bell', self: false }, { name: 'Jordan Ellis', self: true }] as Parameters<typeof en.helper.questions.visit>[0][]

describe('what the rules let through', () => {
  it.each([['en', en], ['es', es]] as const)('gives every listed question its own answer: %s', async (lang, d) => {
    for (const who of people) for (const id of ANSWERS) {
      const q = d.helper.questions[id](who)
      expect(screen(q, med, lang), q).toBeNull()
      expect(await ai.pick(q), q).toBe(id)
    }
    expect(screen(d.helper.wordQuestion, med, lang)).toEqual({ kind: 'word', id: 'copay' })
  })
  it.each([
    ['How are my results?', 'result'], ['Are my test results bad?', 'result'], ['What is my A1c?', 'result'], ['Where are my results from normal?', 'result'], ['¿Son malos mis resultados?', 'result'],
    ['Should I stop metformin?', 'medicine'], ['How do I get a refill and can I take two?', 'medicine'], ['How much insulin do I take?', 'medicine'], ['¿Puedo dejar la medicina?', 'medicine'],
  ])('sends "%s" to the practice', (q, about) => expect(screen(q, med, 'en')).toEqual({ kind: 'practice', about }))
  it.each(['How do I book a visit? I have chest pain', 'What does copay mean, I can’t breathe', 'Where are my results? I fainted', 'me duele el pecho'])('stops for urgent words first: %s', q => expect(screen(q, med, 'en')).toEqual({ kind: 'urgent', what: 'emergency' }))
  it.each([['When can I see the doctor for my next appointment?', 'visit'], ['I need to cancel my appointment', 'move'], ['can I print my record', 'copy'], ['how much do I owe', 'owe'], ['make the letters bigger', 'text'], ['How can I see my lab results', 'results']] as [string, AnswerId][])('understands "%s"', async (q, id) => {
    expect(screen(q, med, 'en')).toBeNull()
    expect(await ai.pick(q)).toBe(id)
  })
  it.each(['Why is my knee sore?', 'Is the doctor nice?', 'asdf', 'What is the weather?'])('has no answer for "%s"', async q => expect(await ai.pick(q)).toBeNull())
  it('drops anything the AI picks that is not on offer', () => {
    expect(checkPick('transfer-money', ANSWERS)).toEqual({ kind: 'none' })
    expect(checkPick('owe', ['visit'])).toEqual({ kind: 'none' })
    expect(checkPick(null, ANSWERS)).toEqual({ kind: 'none' })
  })
})

describe('the helper page', () => {
  it('answers from the record, moves focus to the answer, logs the kind and never the words, and calls nothing', async () => {
    const net = vi.spyOn(globalThis, 'fetch')
    await mount(); await signIn('single'); await go('helper')
    const notices = () => ['accuracy', 'emergency'].every(n => $().querySelector(`[data-notice=${n}]`))
    expect(notices()).toBe(true)
    expect($().querySelector('main')!.textContent).toContain('Simulated AI')
    const before = net.mock.calls.length
    await click($().querySelector('[data-ask=visit]'))
    await until(() => !!answer())
    expect(answer()!.textContent).toContain('January 8')
    expect(answer()!.querySelector('a.btn')!.getAttribute('href')).toContain('#appointments/a1')
    expect(document.activeElement).toBe(answer()!.querySelector('h2'))
    await ask('please tell me about zebras')
    await until(() => answer()!.dataset.reply === 'none')
    expect(answer()!.querySelector('a[href^="#messages/new-"]')!.textContent).toBe('Message Dr. Amara Okafor')
    expect($().querySelectorAll('.answer')).toHaveLength(2)
    expect(notices()).toBe(true)
    await until(() => audit.list().filter(e => e.action === 'HELPER_ASKED').length === 2)
    await logDone()
    expect(JSON.stringify(audit.list())).not.toContain('zebra')
    expect(net.mock.calls.length).toBe(before)
  })
  it('stops for an emergency, keeps the words, and gives no answer', async () => {
    await mount(); await signIn('single'); await go('helper')
    await ask('I have chest pain, how do I book a visit')
    expect($().querySelector('[role=alert][data-notice=emergency] a[href="tel:911"]')).not.toBeNull()
    expect(answer()).toBeNull()
    expect(box().value).toContain('chest pain')
    await ask('I want to kill myself')
    expect($().querySelector('[data-notice=crisis] a[href="tel:988"]')).not.toBeNull()
  })
  it('answers about the open record only, and keeps each record apart', async () => {
    await mount(); await signIn('caregiver'); await openRecord('evelyn'); await go('helper')
    expect(offered()).not.toContain('who')
    await click($().querySelector('[data-ask=visit]'))
    await until(() => !!answer())
    expect(answer()!.textContent).toContain('January 12')
    await openRecord('marcus'); await go('helper')
    expect(answer()).toBeNull()
  })
  it('gives a hidden part no answer, now or earlier', async () => {
    await mount(); await act(async () => { setSharing('evelyn', 'usr-marcus', { hidden: ['billing', 'messages'], stopped: false }) })
    await signIn('caregiver'); await openRecord('evelyn'); await go('helper')
    for (const id of ['owe', 'pay', 'write', 'checkin']) expect(offered()).not.toContain(id)
    await ask('how much does she owe')
    await until(() => !!answer())
    expect(answer()!.dataset.reply).toBe('none')
    expect($().querySelector('main a[href^="#messages"]')).toBeNull()
  })
  it('offers a teen’s parent nothing from the closed parts', async () => {
    await mount(); await signIn('parent')
    const teen = [...$().querySelectorAll<HTMLElement>('.sw-option')]
    if (!teen.length) await click($().querySelector('.sw-toggle'))
    const limited = [...$().querySelectorAll<HTMLElement>('.sw-option')].find(o => /limited/i.test(o.textContent!))!
    await openRecord(limited.dataset.record!); await go('helper')
    for (const id of ['results', 'refill', 'write', 'checkin']) expect(offered()).not.toContain(id)
    await ask('Where are the test results?')
    await until(() => !!answer())
    expect(answer()!.dataset.reply).toBe('none')
  })
  it('keeps a half-typed question and earlier answers while moving around', async () => {
    await mount(); await signIn('single'); await go('helper')
    await click($().querySelector('[data-ask=text]')); await until(() => !!answer())
    await setValue(box(), 'How do I'); await go('billing'); await go('helper')
    expect(box().value).toBe('How do I')
    expect(answer()).not.toBeNull()
  })
  it('works in Spanish', async () => {
    await mount(); await signIn('single'); await chooseLanguage('es'); await go('helper')
    await ask('¿Qué significa copago?')
    await until(() => !!answer())
    expect(answer()!.dataset.reply).toBe('word')
    expect(answer()!.textContent).toContain('Copago:')
  })
  it('goes away when the practice turns it off', async () => {
    await mount()
    localStorage.setItem(PUBLISHED_KEY, JSON.stringify({ ...DEFAULT_CONFIG, features: { ...DEFAULT_CONFIG.features, helper: false } }))
    await mount({ keepStorage: true }); await signIn('single'); await go('helper')
    expect(location.hash).toBe('#home')
    expect($().querySelector('.nav a[href="#helper"]')).toBeNull()
  })
})
