// @vitest-environment jsdom
import { beforeEach, afterAll, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import axe from 'axe-core'
import AdminApp from './AdminApp'
import { staff } from './staff'
import { edit, getState, publish, restore, send, sendBack } from './store'
import { getConfig } from '../config/live'
import { DEFAULT_CONFIG } from '../config/schema'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
window.scrollTo = () => {}
const [dana, robin] = staff
const rename = (name: string) => (c: any) => ({ ...c, practice: { ...c.practice, name } })
let root: Root | null = null, host: HTMLElement
const wait = (ms = 0) => new Promise(r => setTimeout(r, ms))
const $ = (s: string) => host.querySelector<HTMLElement>(s)
const btn = (t: string) => [...host.querySelectorAll<HTMLElement>('button, a')].find(b => b.textContent?.trim().startsWith(t))
const click = async (el?: HTMLElement | null) => { expect(el).toBeTruthy(); await act(async () => { el!.click(); await wait(5) }) }
const go = (h: string) => act(async () => { location.hash = h; window.dispatchEvent(new HashChangeEvent('hashchange')); await wait(5) })
async function type(sel: string, v: string) {
  const el = $(sel) as HTMLInputElement
  await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) })
}
async function open(who?: 'dana' | 'robin') {
  if (root) await act(async () => root!.unmount())
  host?.remove(); host = document.createElement('div'); document.body.appendChild(host)
  location.hash = ''
  root = createRoot(host)
  await act(async () => root!.render(<AdminApp />))
  if (!who) return
  await click($(`input[value=${who}]`)); await click(btn('Continue as'))
  await type('#otp', $('.code-demo strong')!.textContent!)
  await act(async () => { host.querySelector('form')!.requestSubmit(); await wait(5) })
  expect($('.admin')).not.toBeNull()
}
beforeEach(() => localStorage.clear())
afterAll(async () => { if (root) await act(async () => root!.unmount()) })

describe('who can do what', () => {
  it('goes from draft to approval to live, and records it', () => {
    expect(edit(dana, rename('Maple Clinic'))).toBe('')
    expect(getConfig().practice.name).toBe('Oakridge Family Medicine')
    const d = getState().draft!
    expect(publish(dana, d.id, 'because')).toMatch(/Only an approver/)
    expect(publish(robin, d.id, 'because')).toMatch(/not been sent/)
    expect(send(dana, d.id, '')).toMatch(/Say why/)
    expect(send(dana, d.id, 'New name')).toBe('')
    expect(sendBack(dana, getState().draft!.id, 'nope')).toMatch(/Only an approver/)
    expect(publish(robin, getState().draft!.id, '')).toBe('')
    expect(getConfig().practice.name).toBe('Maple Clinic')
    expect(getState().draft).toBeNull()
    expect(getState().history).toMatchObject([{ rev: 1, by: 'robin', sentBy: 'dana', reason: 'New name', noSecondCheck: false }])
  })
  it('lets an approver publish their own change, and marks it', () => {
    edit(robin, rename('Maple Clinic'))
    expect(publish(robin, getState().draft!.id, 'Urgent')).toBe('')
    expect(getState().history[0].noSecondCheck).toBe(true)
  })
  it('marks a draft both people changed', () => {
    edit(dana, rename('Maple Clinic')); edit(robin, rename('Maple Street Clinic'))
    send(dana, getState().draft!.id, 'New name'); publish(robin, getState().draft!.id, '')
    expect(getState().history[0].noSecondCheck).toBe(true)
  })
  it('refuses to publish a draft that changed after it was reviewed', () => {
    edit(dana, rename('Maple Clinic')); send(dana, getState().draft!.id, 'New name')
    const seen = getState().draft!.id
    edit(dana, rename('Something Else'))
    expect(getState().draft!.status).toBe('editing')
    expect(publish(robin, seen, '')).toMatch(/changed while you were looking/)
    expect(getConfig()).toEqual(DEFAULT_CONFIG)
  })
  it('never publishes or sends settings with problems', () => {
    edit(robin, c => ({ ...c, practice: { ...c.practice, phone: '555' } }))
    const id = getState().draft!.id
    expect(send(robin, id, 'reason')).toMatch(/Fix/)
    expect(publish(robin, id, 'reason')).toMatch(/Fix/)
  })
  it('restores by adding to the history', () => {
    for (const n of ['One Clinic', 'Two Clinic']) { edit(robin, rename(n)); publish(robin, getState().draft!.id, 'rename') }
    expect(restore(robin, 1)).toBe('')
    publish(robin, getState().draft!.id, '  Go back  ')
    expect(getState().history.map(h => h.config.practice.name)).toEqual(['One Clinic', 'Two Clinic', 'One Clinic'])
    expect(restore(robin, 0)).toBe('')
  })
  it('puts everything back if the browser refuses part of a save', () => {
    edit(robin, rename('Maple Clinic'))
    const id = getState().draft!.id, real = Storage.prototype.setItem
    Storage.prototype.setItem = function (k: string, v: string) { if (k === 'ppd.config.published') throw new Error('full'); real.call(this, k, v) }
    try { expect(publish(robin, id, 'reason')).toMatch(/didn't save/) } finally { Storage.prototype.setItem = real }
    expect(getState().history).toEqual([])
    expect(getState().draft!.id).toBe(id)
  })
  it('ignores damaged drafts and history', () => {
    localStorage.setItem('ppd.config.draft', '{"id":1}'); localStorage.setItem('ppd.config.history', '[{"rev":"x"},null,5]')
    expect(getState()).toMatchObject({ draft: null, history: [] })
  })
})

describe('admin screens', () => {
  it('walks an editor and an approver through a change', async () => {
    await open('dana')
    await type('#phone', '555')
    expect($('#phone-err')!.textContent).toContain('10 digits')
    expect($('#phone')!.getAttribute('aria-invalid')).toBe('true')
    expect(btn('Preview')).toBeUndefined()
    await go('review')
    expect($('.error-box a')!.getAttribute('href')).toBe('#practice')
    expect(btn('Send for approval')).toBeUndefined()
    await go('practice'); await type('#phone', '5550107000')
    expect(btn('Preview')!.getAttribute('href')).toBe('../?preview=1')
    await go('features'); await click($('input[name=billing]'))
    await go('review')
    expect($('.changes')!.textContent).toMatch(/Main phone.*\(555\) 010-4400.*\(555\) 010-7000.*Billing.*On.*Off/)
    expect(btn('Publish')).toBeUndefined()
    await type('#reason', 'New phone system'); await click(btn('Send for approval'))
    expect($('.notice')!.textContent).toBe('Sent for approval.')
    await open('robin'); await go('review')
    await type('#note', 'Keep billing on'); await click(btn('Send back'))
    expect(getState().draft!.status).toBe('editing')
    await open('dana'); await go('review')
    expect($('.prep-note.warn')!.textContent).toContain('Keep billing on')
    await go('features'); await click($('input[name=billing]')); await go('review'); await click(btn('Send for approval'))
    await open('robin'); await go('review'); await click(btn('Publish to patients'))
    expect(getConfig()).toMatchObject({ practice: { phone: '(555) 010-7000' }, features: { billing: true } })
    await go('history')
    expect(host.textContent).toMatch(/Published by Robin Castellano.*Sent by Dana Whitfield.*New phone system/)
    await click(btn('Reset the demo')); await click(btn('Yes, reset'))
    expect(getConfig()).toEqual(DEFAULT_CONFIG)
  }, 20_000)

  it('locks after five wrong codes', async () => {
    await open(); await click(btn('Continue as'))
    const wrong = $('.code-demo strong')!.textContent === '000000' ? '111111' : '000000'
    for (let i = 0; i < 5; i++) { await type('#otp', wrong); await act(async () => { host.querySelector('form')!.requestSubmit() }) }
    expect($('#otp-err')!.textContent).toContain('Too many tries')
    expect(($('#otp') as HTMLInputElement).disabled).toBe(true)
  })

  it('passes axe on every screen, with and without problems, for both roles', async () => {
    document.documentElement.lang = 'en'
    const ok = async (at: string) => {
      const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { 'color-contrast': { enabled: false } } })
      expect(res.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')}`), at).toEqual([])
    }
    await open(); await ok('sign in'); await click(btn('Continue as')); await ok('code')
    const pages = ['practice', 'features', 'notices', 'review', 'history', 'always-on']
    for (const who of ['dana', 'robin'] as const) {
      localStorage.clear()
      await open(who)
      for (const p of pages) { await go(p); await ok(`${who} ${p} clean`) }
      act(() => { edit(dana, c => ({ ...c, practice: { ...c.practice, name: '', hours: { ...c.practice.hours, mon: { open: '09:00', close: '08:00' } } }, notice: { ...c.notice, on: true } })) })
      for (const p of pages) { await go(p); await ok(`${who} ${p} with problems`) }
      act(() => { localStorage.clear(); edit(robin, rename('Maple Clinic')); publish(robin, getState().draft!.id, 'rename'); edit(dana, rename('Oak Clinic')); send(dana, getState().draft!.id, 'again') })
      for (const p of pages) { await go(p); await ok(`${who} ${p} waiting`) }
      await go('review'); await click(btn('Discard')); await ok(`${who} asking`)
    }
  }, 60_000)
})
