// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { setSharing } from './choices'
import { PUBLISHED_KEY } from './config/live'
import { DEFAULT_CONFIG } from './config/schema'
import { $, chooseLanguage, click, go, mount, openRecord, signIn, until, wait } from './test-helpers'

const rows = () => [...$().querySelectorAll<HTMLElement>('[data-followup]')]
const open = () => rows().filter(r => /Not booked|Cancelled/.test(r.textContent!))
const pause = () => act(async () => { await wait(20) })

describe('booking from the follow-up list', () => {
  it('names the test on every button, books it, and moves focus to the updated line', async () => {
    await mount(); await signIn('single'); await go('results')
    expect(open().length).toBeGreaterThan(0)
    for (const r of rows()) {
      const b = r.querySelector('button.btn.primary')
      expect(!!b, r.textContent!).toBe(open().includes(r))
      if (b) expect(b.textContent).toBe(`Book a follow-up for ${r.querySelector('strong')!.textContent}`)
    }
    const id = open()[0].dataset.followup!
    const row = () => rows().find(r => r.dataset.followup === id)!
    const button = () => row().querySelector<HTMLElement>('button.btn.primary')
    await click(button()); await pause()
    expect(document.activeElement).toBe(row().querySelector('form select')); expect(row().querySelector('form h2')!.textContent).toBe(button()!.textContent)
    expect(button()!.getAttribute('aria-expanded')).toBe('true')
    const form = row().querySelector('form')!
    await click(form.querySelector('input[name=slot]'))
    await act(async () => { form.requestSubmit() })
    await until(() => !button())
    await pause()
    expect(row().textContent).toMatch(/Booked/)
    expect(document.activeElement).toBe(row().querySelector('.fu-name'))
  })
  it('names the test in Spanish', async () => {
    await mount(); await signIn('single'); await chooseLanguage('es'); await go('results')
    expect($().querySelector('[data-followup] button.btn.primary')!.textContent).toMatch(/^Hacer cita de seguimiento: ./)
  })
  it('offers a call when online booking is off', async () => {
    await mount()
    localStorage.setItem(PUBLISHED_KEY, JSON.stringify({ ...DEFAULT_CONFIG, features: { ...DEFAULT_CONFIG.features, booking: false } }))
    await mount({ keepStorage: true }); await signIn('single'); await go('results')
    expect($().querySelector('[data-followup] button.btn.primary')).toBeNull()
    expect(open()[0].querySelector('a[href^="tel:"]')!.textContent).toMatch(/^Call .*: Book a follow-up for /)
  })
  it('offers a call to a caregiver who can’t open visits', async () => {
    await mount(); await act(async () => { setSharing('evelyn', 'usr-marcus', { hidden: ['appointments'] }) })
    await signIn('caregiver'); await openRecord('evelyn'); await go('results')
    expect(open().length).toBeGreaterThan(0)
    expect(open()[0].querySelector('a[href^="tel:"]')).not.toBeNull()
    expect($().querySelector('[data-followup] button.btn.primary')).toBeNull()
  })
})
