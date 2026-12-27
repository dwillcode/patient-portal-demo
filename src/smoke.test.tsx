// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import App, { routes } from './App'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as any).ResizeObserver ??= class { observe() {} disconnect() {} }
window.scrollTo = () => {}

const wait = (ms = 0) => new Promise(r => setTimeout(r, ms))

describe('portal smoke test', () => {
  it('signs in with the second factor and renders every screen', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    await act(async () => { createRoot(host).render(<App />) })

    const start = [...host.querySelectorAll('button')].find(b => b.textContent?.includes('Continue as Jordan Rivera'))!
    await act(async () => { start.click() })
    const code = host.querySelector('.code-demo strong')!.textContent!
    const input = host.querySelector<HTMLInputElement>('#otp')!
    await act(async () => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      set.call(input, code)
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => { host.querySelector('form')!.requestSubmit() })
    for (let i = 0; i < 160 && !host.querySelector('.shell'); i++) await act(async () => { await wait(25) })
    expect(host.querySelector('.shell')).not.toBeNull()

    const seen: string[] = []
    for (const r of routes) {
      await act(async () => { location.hash = r.id; window.dispatchEvent(new HashChangeEvent('hashchange')); await wait(20) })
      const h1 = host.querySelector('h1')!.textContent
      expect(h1, r.id).toBeTruthy()
      seen.push(`${r.id}: ${h1}`)
      if (r.id === 'security') expect(host.textContent).toContain('Access log')
    }
  })

  it('explains results in plain language and tracks a booked follow-up until done', async () => {
    const host = document.body.querySelector('div')!
    const click = async (el: Element | undefined) => { expect(el).toBeTruthy(); await act(async () => { (el as HTMLElement).click(); await wait(20) }) }
    const byText = (sel: string, text: string) => [...host.querySelectorAll(sel)].find(b => b.textContent?.includes(text))

    await act(async () => { location.hash = 'results'; window.dispatchEvent(new HashChangeEvent('hashchange')); await wait(20) })
    expect(host.textContent).toContain('What it measures.')
    await click(byText('.panel-head', 'Lipid panel'))
    expect(host.textContent).toContain('Not reviewed by your doctor yet')
    expect(host.textContent).toContain("Your result is 162 mg/dL, which is above the lab's normal range of 149 mg/dL or lower.")

    await click(byText('button', 'Book a follow-up'))
    const form = byText('form', 'Book a follow-up for Triglycerides') as HTMLFormElement
    expect(form).toBeTruthy()
    await click(form.querySelector('input[name="slot"]')!)
    await act(async () => { form.requestSubmit(); await wait(20) })
    expect(host.textContent).toContain('Booked for')

    await click(byText('button', 'Mark visit done (demo)'))
    expect(host.textContent).toContain('Follow-up done on')
  })
})
