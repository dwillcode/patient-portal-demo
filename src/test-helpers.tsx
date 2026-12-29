import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, expect } from 'vitest'
import { clearToastTimers } from './store'
import App from './App'
import { audit } from './security/audit'
import { resetChoices } from './choices'
import type { Persona } from './data/households'
import { setLangForTests } from './i18n'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
;(globalThis as any).ResizeObserver ??= class { observe() {} disconnect() {} }
window.scrollTo = () => {}

export const wait = (ms = 0) => new Promise(r => setTimeout(r, ms))

/** Waits (inside act) until check() is true, so slow test machines don't cause false failures. */
export async function until(check: () => boolean, ms = 4000) {
  const end = Date.now() + ms
  while (!check() && Date.now() < end) await act(async () => { await wait(25) })
}
/** Waits until the access log has written everything so far. Use it before checking what is, or isn't, in the log. */
export const logDone = () => act(async () => { await audit.settled() })
let root: Root | null = null
let host: HTMLElement

/** Mounts a fresh app at #root, unmounting any earlier one. */
export async function mount({ keepStorage = false } = {}) {
  clearToastTimers()
  if (root) await act(async () => root!.unmount())
  await audit.settled()
  resetChoices()
  if (!keepStorage) { sessionStorage.clear(); localStorage.clear() }
  setLangForTests((sessionStorage.getItem('ppd.lang') as 'en' | 'es' | null) ?? 'en')
  document.documentElement.className = ''
  history.replaceState(null, '', location.pathname)
  document.documentElement.removeAttribute('style')
  delete document.documentElement.dataset.textScale
  document.getElementById('root')?.remove()
  host = document.createElement('div')
  host.id = 'root'
  document.body.appendChild(host)
  root = createRoot(host)
  await act(async () => { root!.render(<App />) })
  return host
}

// Cancel timers and unmount before jsdom is torn down, so nothing fires into a closed window.
afterAll(async () => {
  clearToastTimers()
  if (root) await act(async () => root!.unmount())
  root = null
})

export const $ = () => host
export const byText = (sel: string, text: string) =>
  [...host.querySelectorAll(sel)].find(b => b.textContent?.includes(text)) as HTMLElement | undefined
export async function click(el?: Element | null) {
  expect(el).toBeTruthy()
  await act(async () => { (el as HTMLElement).click(); await wait(20) })
}
export async function go(id: string) {
  await act(async () => { location.hash = id; window.dispatchEvent(new HashChangeEvent('hashchange')); await wait(20) })
}
export async function setValue(el: HTMLInputElement | HTMLSelectElement, v: string) {
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  await act(async () => {
    Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }))
  })
}

/** Picks a demo account, passes the one-time code, and lands on Home. */
export async function signIn(personaId: Persona['id']) {
  // After signing out, the sign-in page appears once the log has its last entry.
  await until(() => !!host.querySelector('.signin'))
  await click(host.querySelector(`input[name="persona"][value="${personaId}"]`))
  await click(host.querySelector('.signin-panel button.btn.primary.wide'))
  const code = host.querySelector('.code-demo strong')!.textContent!
  await setValue(host.querySelector<HTMLInputElement>('#otp')!, code)
  await act(async () => { host.querySelector('form')!.requestSubmit() })
  await until(() => !!host.querySelector('.shell'))
  expect(host.querySelector('.shell'), `signed in as ${personaId}`).not.toBeNull()
}

/** Opens another record from the switcher in the top bar. */
export async function openRecord(recordId: string) {
  if (!host.querySelector('.sw-panel')) await click(host.querySelector('.sw-toggle'))
  await click(host.querySelector(`.sw-option[data-record="${recordId}"]`))
  expect(host.querySelector('.sw-panel'), 'switcher closes after a pick').toBeNull()
}

/** Picks a language from the first language picker on the page. */
export async function chooseLanguage(lang: 'en' | 'es') {
  await setValue(host.querySelector<HTMLSelectElement>('.lang-pick select')!, lang)
}
