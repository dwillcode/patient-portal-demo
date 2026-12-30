// @vitest-environment jsdom
/** The before-and-after demo: "after" is clean, "before" still has its faults, and the numbers on the audit page are current. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import axe from 'axe-core'
import { existsSync, readFileSync } from 'node:fs'
import { files, fingerprint, PAGES, render, resultsHtml, VERSIONS, type Version } from '../audit/pages'

const all = files(), results = JSON.parse(readFileSync('audit/results.json', 'utf8'))
const audit = readFileSync('audit/index.html', 'utf8').replace('<!--results-->', resultsHtml(results))
const load = (html: string) => { document.documentElement.lang = 'en'; document.head.innerHTML = '<title>Page</title>'; document.body.innerHTML = html.replace(/[\s\S]*<body>|<\/body>[\s\S]*/g, '') }
const open = (v: Version, page: string, query = '') => {
  history.replaceState(null, '', `/${query}`)
  load(render(v, page))
  const ready: (() => void)[] = []
  const spy = vi.spyOn(document, 'addEventListener').mockImplementation(((type: string, f: () => void) => { if (type === 'DOMContentLoaded') ready.push(f) }) as never)
  new Function(readFileSync(`public/audit/${v}.js`, 'utf8'))()
  ready.forEach(f => f())
  spy.mockRestore()
}
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const faults = async () => (await axe.run(document, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html.slice(0, 90)}`)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'clearInterval', 'clearTimeout'] })
  window.matchMedia = (() => ({ matches: false })) as never
  sessionStorage.clear()
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true }
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')) }
})
afterEach(() => vi.useRealTimers())

it('shows results measured from the versions as they are now', () => {
  expect(results.fingerprint, 'A version changed. Build, then run audit/measure.mjs again.').toBe(fingerprint())
  expect(results.rows.length).toBeGreaterThan(5)
})
it('passes axe on the audit page and on every page of the after version', async () => {
  vi.useRealTimers()
  load(audit)
  expect(await faults()).toEqual([])
  for (const page of PAGES) { open('after', page); expect(await faults(), page).toEqual([]) }
}, 30_000)
it('keeps the faults in the before version', async () => {
  vi.useRealTimers()
  open('before', 'request')
  expect(await faults()).toEqual(expect.arrayContaining(['image-alt', 'region'].map(id => expect.stringContaining(id))))
  expect($(`[id="${$<HTMLAnchorElement>('.skip').hash.slice(1)}"]`)).toBeNull()
})
it('has no broken links in either version', () => {
  for (const v of VERSIONS) for (const page of PAGES) {
    load(render(v, page))
    for (const a of document.querySelectorAll('a')) {
      const h = a.getAttribute('href')!
      if (h.startsWith('#')) { if (!a.matches('.before .skip, [data-close-menu], .skip')) expect($(h), `${v}/${page} ${h}`).not.toBeNull() }
      else if (!/^tel:|^\.\.\/(\.\.\/)?$/.test(h)) expect(Object.keys(all), `${v}/${page} ${h}`).toContain(new URL(h, `http://x/${v}/${page}.html`).pathname.slice(1).replace(/\/$/, '/index.html'))
    }
    for (const i of document.querySelectorAll('img')) expect(all).toHaveProperty([i.getAttribute('src')!.replace('../', '')])
  }
  load(audit)
  for (const a of document.querySelectorAll('a')) {
    const h = a.getAttribute('href')!
    if (h === '../work/') continue
    if (h.startsWith('#')) expect($(h)).not.toBeNull()
    else expect(all).toHaveProperty([h.replace('./', '').replace(/\/$/, '/index.html')])
  }
  expect(document.querySelectorAll('.findings > li')).toHaveLength(12)
  expect(existsSync('audit/audit.css')).toBe(true)
})
it('the notice takes the keyboard before, and never does after', () => {
  open('before', 'providers')
  $('.bio').focus()
  vi.advanceTimersByTime(2100)
  expect(document.activeElement).toBe($('.banner'))
  open('after', 'providers')
  $('.bio').focus()
  vi.advanceTimersByTime(9000)
  expect(document.activeElement).toBe($('.bio'))
  $('[data-close-banner]').click()
  expect(document.activeElement).toBe($('.brand'))
  open('after', 'request')
  expect($('.banner')).toBeNull()
})
it('the after menu says if it’s open and gives focus back', () => {
  open('after', 'index')
  const b = $('[data-menu]')
  b.click()
  expect(b.getAttribute('aria-expanded')).toBe('true')
  $('[data-close-menu]').click()
  expect(b.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(b)
})
it('the after filter says how many clinics it found', () => {
  open('after', 'index')
  $<HTMLSelectElement>('#town').value = 'Tamarack'
  $('#town').dispatchEvent(new Event('change'))
  expect($('[data-count]').textContent).toBe('Showing 1 clinic in Tamarack')
  expect(document.querySelectorAll('.clinics li:not([hidden])')).toHaveLength(1)
})
it('the after form links each error to its field, then confirms and says it’s simulated', async () => {
  open('after', 'request', '?clinic=mill&provider=beaumont')
  const send = () => $('form').dispatchEvent(new Event('submit', { cancelable: true }))
  expect($<HTMLSelectElement>('#clinic').value).toBe('mill')
  send()
  expect(document.activeElement).toBe($('[data-errors]'))
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-errors] a')]
  expect(links).toHaveLength(4)
  for (const a of links) { a.click(); expect(document.activeElement!.id).toBe(a.hash.slice(1)) }
  expect($('#contact').getAttribute('aria-describedby')).toBe('contact-e contact-h')
  vi.useRealTimers()
  expect(await faults()).toEqual([])
  $('#been').click()
  for (const [id, text] of [['reason', 'A checkup'], ['name', 'Pat Doe'], ['contact', '555-555-0100']]) $<HTMLInputElement>(`#${id}`).value = text
  send()
  expect($('form').hidden).toBe(true)
  expect(document.activeElement!.textContent).toBe('Request received')
  expect($('[data-done]').textContent).toMatch(/at Old Mill Clinic with Curtis Beaumont\.[\s\S]*Simulated\. Nothing was sent/)
  expect(await faults()).toEqual([])
})
