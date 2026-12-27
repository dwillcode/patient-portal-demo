// @vitest-environment jsdom
/**
 * Automated accessibility checks (axe-core) on every screen and state a
 * visitor can reach. jsdom has no layout engine, so axe's colour-contrast
 * rule can't run here; contrast is checked from the CSS tokens in
 * contrast.test.ts instead.
 */
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import axe from 'axe-core'
import App, { routes } from './App'
import { clearToastTimers } from './store'
import { afterAll } from 'vitest'
let appRoot: ReturnType<typeof createRoot> | null = null
afterAll(async () => { clearToastTimers(); if (appRoot) await act(async () => appRoot!.unmount()) })

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as any).ResizeObserver ??= class { observe() {} disconnect() {} }
window.scrollTo = () => {}

const wait = (ms = 0) => new Promise(r => setTimeout(r, ms))
const host = () => document.getElementById('root')!
const byText = (sel: string, text: string) => [...host().querySelectorAll(sel)].find(b => b.textContent?.includes(text)) as HTMLElement | undefined
const click = async (el?: Element | null) => { expect(el).toBeTruthy(); await act(async () => { (el as HTMLElement).click(); await wait(20) }) }
const go = async (id: string) => act(async () => { location.hash = id; window.dispatchEvent(new HashChangeEvent('hashchange')); await wait(20) })

async function check(state: string) {
  const res = await axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false } },
  })
  const problems = res.violations.map(v => `${v.id}: ${v.help} (${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')})`)
  expect(problems, state).toEqual([])
  expect(res.passes.length, `${state}: axe ran no checks`).toBeGreaterThan(10)
}

describe('accessibility (axe, WCAG 2.1 A and AA)', () => {
  it('catches a known failure, so a pass means something', async () => {
    const bad = document.createElement('div')
    bad.innerHTML = '<input type="text"><button></button><img src="x.png">'
    document.body.appendChild(bad)
    const res = await axe.run(bad, { runOnly: { type: 'tag', values: ['wcag2a'] } })
    expect(res.violations.map(v => v.id).sort()).toEqual(expect.arrayContaining(['button-name', 'image-alt', 'label']))
    bad.remove()
  })

  it('passes on every screen and state', async () => {
    document.documentElement.lang = 'en'
    document.title = 'Patient portal demo'
    const root = document.createElement('div')
    root.id = 'root'
    document.body.appendChild(root)
    appRoot = createRoot(root)
    await act(async () => { appRoot!.render(<App />) })

    await check('sign-in')
    await click(byText('button', 'Continue as Jordan Rivera'))
    await check('one-time code')

    // A wrong code shows an error, which must also pass.
    const input = host().querySelector<HTMLInputElement>('#otp')!
    const setVal = (v: string) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, v)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const code = host().querySelector('.code-demo strong')!.textContent!
    await act(async () => { setVal(code === '000000' ? '111111' : '000000') })
    await act(async () => { host().querySelector('form')!.requestSubmit() })
    for (let i = 0; i < 160 && !host().textContent?.includes("That code didn't match"); i++) await act(async () => { await wait(25) })
    expect(host().textContent).toContain("That code didn't match")
    await check('wrong code')
    await act(async () => { setVal(code) })
    await act(async () => { host().querySelector('form')!.requestSubmit() })
    for (let i = 0; i < 160 && !host().querySelector('.shell'); i++) await act(async () => { await wait(25) })

    for (const r of routes) {
      await go(r.id)
      expect(document.title).toContain(r.label)
      await check(r.id)
    }

    await go('results')
    await click(byText('.panel-head', 'Lipid panel'))
    await click(byText('button', 'Book a follow-up'))
    await check('results with booking form open')

    await go('appointments')
    await click(byText('button', 'Book a visit'))
    await click(byText('button', 'Book visit'))
    expect(host().textContent).toContain('Pick a time')
    await check('booking form with error')

    await go('messages')
    await click(byText('button', 'New message'))
    await click(byText('button', 'Send message'))
    expect(host().querySelectorAll('[aria-invalid="true"]').length).toBe(3)
    await check('compose with errors')

    await go('record')
    await click(host().querySelector('button[aria-label^="Show"]'))
    await check('identifier revealed')

    await go('settings')
    for (const n of ['contrast', 'bigTargets', 'easyRead']) await click(host().querySelector(`input[name="${n}"]`))
    await click(host().querySelector('input[name="text-size"][value="2"]'))
    await check('settings with display options on')
    await go('results')
    await check('results with easy-read notes')
    await click(host().querySelector('.nav-toggle'))
    await check('sidebar collapsed')
  }, 30_000)
})
