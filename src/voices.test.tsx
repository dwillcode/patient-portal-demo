// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import axe from 'axe-core'
import { routes } from './App'
import { setNeeds, setWritten } from './choices'
import { audit } from './security/audit'
import { $, byText, chooseLanguage, click, go, mount, signIn, until, logDone } from './test-helpers'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const main = () => q('#main')!.textContent!
const type = (el: Element, v: string) => act(async () => {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : HTMLInputElement
  Object.getOwnPropertyDescriptor(proto.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true }))
})
const clean = async (at: string) => {
  const res = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'], rules: { 'color-contrast': { enabled: false } } })
  expect(res.violations.map(v => `${at} ${v.id}: ${v.nodes[0].html.slice(0, 120)}`)).toEqual([])
}

describe('interpreter on screen', () => {
  const call = async () => { await click(byText('button', 'Go to the waiting room')); await click(byText('button', 'start the call')) }
  it('shows a confirmed interpreter largest, and lets the patient choose', async () => {
    await mount(); await signIn('single')
    await act(async () => setNeeds('jordan', { sign: 'asl' }))
    await go('appointments/video-a2')
    await click(byText('button', 'Play the clinic confirming'))
    await call()
    expect(q('.stage')!.dataset.big).toBe('sign')
    expect(main()).toContain('Riley Quinn is largest.')
    expect(main()).toContain("We don't show made-up signing.")
    await click(q('input[name=largest][value=doctor]')); expect(main()).toContain('Dr. Lena Park is largest.')
    await click(q('input[name=largest][value=same]')); expect(main()).toContain('All are the same size.')
    expect(q('.who-pic')!.getAttribute('width')).toBe('130')
    expect(q('.said.large')).toBeNull()
    await click(byText('button', 'Bigger captions')); expect(q('.said.large')).not.toBeNull()
    await clean('call')
  })
  it('never pretends an unconfirmed interpreter is there, and offers a text', async () => {
    await mount(); await signIn('single')
    await act(async () => setNeeds('jordan', { spoken: 'vi' }))
    await go('appointments/video-a2'); await call()
    expect(q('.tiles')).toBeNull()
    expect(q('[data-missing]')!.textContent).toContain('Spoken-language interpreter: not confirmed, so nobody has joined.')
    expect(q('[data-missing] a[href^="sms:"]')).not.toBeNull()
  })
  it('leaves the call as it was for everyone else', async () => {
    await mount(); await signIn('single'); await go('appointments/video-a2')
    expect(q('#main a[href="#choices/needs"]')).not.toBeNull()
    await call()
    expect(q('.tiles, [data-missing], input[name=largest]')).toBeNull()
  })
})

describe('reporting an accessibility problem', () => {
  const open = () => click(q('.report>button'))
  const submit = () => act(async () => { q('.report form')!.closest('form')!.requestSubmit() })
  const words = () => q('textarea[name=report-what]') as HTMLTextAreaElement
  for (const who of ['single', 'caregiver', 'parent', 'sharing'] as const) it(`is on every page: ${who}`, async () => {
    await mount(); await signIn(who)
    for (const r of routes) { await go(r.id); expect(q('.report>button'), r.id).not.toBeNull() }
  })
  it('notes the page, says it was simulated, and keeps the words out of the log', async () => {
    const net = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('no network'))
    await mount(); await signIn('single'); await go('results'); await open()
    expect((q('select[name=report-page]') as HTMLSelectElement).value).toBe('results')
    await submit()
    expect(document.activeElement).toBe(words()); expect(words().getAttribute('aria-invalid')).toBe('true')
    await type(words(), 'SECRET-WORDS'); await clean('report')
    // Moving to another page keeps what was typed, and the page it's about.
    await go('billing'); expect(words().value).toBe('SECRET-WORDS')
    await click(q('input[name=report-reply][value=message]')); await submit()
    expect(document.activeElement!.textContent).toBe('Thank you. Your report is ready.')
    expect(q('.report')!.textContent).toContain('"Test results"'); expect(q('.report')!.textContent).toContain('Nothing is sent to a clinic.')
    await until(() => audit.list().some(e => e.action === 'ACCESS_PROBLEM_REPORTED'))
    await logDone()
    expect(audit.list().find(e => e.action === 'ACCESS_PROBLEM_REPORTED')!.resource).toBe('Patient/jordan/page/results')
    expect(JSON.stringify(audit.list())).not.toContain('SECRET')
    expect(net).not.toHaveBeenCalled(); net.mockRestore()
  })
  it('shows 911 first for urgent words, then lets a false alarm through', async () => {
    await mount(); await signIn('single'); await open(); await type(words(), 'I have chest pain'); await submit()
    expect(q('.report .urgent')!.dataset.notice).toBe('emergency'); expect(words().value).toBe('I have chest pain')
    await submit(); expect(q('.report')!.textContent).toContain('Your report is ready')
  })
  it('opens from the menu search, and never offers a call', async () => {
    await mount(); await signIn('single'); await act(async () => setWritten('usr-jordan', true)); await go('settings/report')
    expect(document.activeElement!.textContent).toBe('Report an accessibility problem')
    expect(q('.report form')!.textContent).toContain("We won't call.")
  })
  it('offers a way in from the sign-in page', async () => {
    await mount()
    expect(q('.signin-help a[href^="sms:"]')).not.toBeNull(); expect(q('.signin-help a[href="tel:711"]')).not.toBeNull()
  })
})

describe('ASL videos', () => {
  it('says there are none yet, shows the words, and never shows a stand-in', async () => {
    await mount(); await signIn('single')
    await act(async () => setNeeds('jordan', { sign: 'asl' })); await go('choices')
    expect(q('#main a[href="#asl"]')).not.toBeNull()
    await go('asl'); expect(main()).toContain('No videos yet.')
    expect(q('#main video, #main iframe')).toBeNull(); expect(main().match(/Video not made yet/g)).toHaveLength(4)
    await clean('asl'); await chooseLanguage('es'); await clean('asl es'); expect(main()).toContain('Todavía no hay videos.')
  })
})
