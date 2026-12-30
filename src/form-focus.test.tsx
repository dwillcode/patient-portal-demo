// @vitest-environment jsdom
/** A form that opens from a button or link puts focus on its first field, and gives it back when it closes. */
import { describe, expect, it } from 'vitest'
import { $, byText, click, go, mount, setValue, signIn, wait } from './test-helpers'

const q = <T extends HTMLElement = HTMLElement>(s: string) => $().querySelector<T>(s)!
const focused = () => document.activeElement as HTMLElement
/** The words that name a form: its heading. */
const nameOf = (f: Element) => f.getAttribute('aria-labelledby')!.split(' ').map(id => document.getElementById(id)!.textContent).join(' ')

describe('forms that open', () => {
  it('starts a booking at the first field, and returns to the button', async () => {
    await mount(); await signIn('single'); await go('appointments')
    await click(q('[data-book]'))
    expect(focused()).toBe(q('form.form select')); expect(nameOf(q('form.form'))).toContain('Book a visit')
    await click(byText('form.form button', 'Cancel')); await wait(20)
    expect(focused()).toBe(q('[data-book]'))
    await click(q('[data-book]')); await click(q('form.form .slot input')); await click(byText('form.form button.primary', 'Book')); await wait(20)
    expect(focused().getAttribute('data-item')).toMatch(/^a\d{10}/)
  })
  it('starts a booking from a link the same way', async () => {
    await mount(); await signIn('single'); await go('appointments/new-park')
    expect(focused()).toBe(q('form.form select')); expect((focused() as HTMLSelectElement).value).toBe('park')
  })
  it('starts rescheduling at the first time', async () => {
    await mount(); await signIn('single'); await go('appointments'); await click(byText('.appt button', 'Reschedule'))
    expect(focused()).toBe(q('.move input[type=radio]'))
  })
  it('starts a new message at the topic, with the 911 note attached, and comes back to it', async () => {
    await mount(); await signIn('single'); await go('messages'); await click(byText('.page-head button', 'New message'))
    expect(focused()).toBe(q('select[name=topic]')); expect(nameOf(q('form.form'))).toBe('New message')
    expect(document.getElementById(focused().getAttribute('aria-describedby')!)!.textContent).toContain('911')
    q('h1').focus(); await click(byText('.page-head button', 'New message')); expect(focused()).toBe(q('select[name=topic]'))
  })
  it('starts a report at its first field', async () => {
    await mount(); await signIn('single'); await click(byText('.report button', 'Report an accessibility problem'))
    expect(focused()).toBe(q('.report-box select')); expect(nameOf(q('.report-box'))).toBe('Report an accessibility problem')
  })
})

describe('links in an error list', () => {
  const links = () => [...$().querySelectorAll<HTMLAnchorElement>('.error-box a')]
  /** Every link lands on a marked field whose own error says what to do, and stays on this page. */
  const followAll = async () => {
    const here = location.hash
    for (const a of links()) {
      await click(a)
      const el = focused(), told = el.closest('fieldset[aria-describedby]') ?? el
      expect(el.matches('input,select,textarea'), a.textContent!).toBe(true); expect('arrived' in el.dataset).toBe(true)
      expect(told.getAttribute('aria-describedby')!.split(' ').some(id => document.getElementById(id)!.matches('.field-error'))).toBe(true)
      expect(location.hash).toBe(here)
    }
  }
  it('go to each check-in question, and the rest stay as each is answered', async () => {
    await mount(); await signIn('single'); await go('appointments/checkin-a1')
    await click(byText('.checkin form button', 'Next'))
    expect(focused()).toBe(q('.error-box')); expect(links().length).toBe(2); await followAll()
    await click(q('input[name=contact][value=ok]')); expect(links().map(a => a.textContent)).toEqual(['Is the insurance right?'])
    await click(q('input[name=plan][value=ok]')); expect(q('.error-box')).toBeNull(); expect(q('.field-error')).toBeNull()
  })
  it('go to each part of a new message', async () => {
    await mount(); await signIn('single'); await go('messages/new'); await click(byText('form.form button.primary', 'Send'))
    expect(focused()).toBe(q('.error-box')); expect(links().length).toBe(3); await followAll()
    await setValue(q<HTMLInputElement>('input[name=subject]'), 'A question'); expect(links().length).toBe(2)
  })
  it('go to the times when booking and rescheduling', async () => {
    await mount(); await signIn('single'); await go('appointments/new'); await click(byText('form.form button.primary', 'Book'))
    expect(links().length).toBe(1); await followAll()
    await click(q('form.form .slot input')); expect(links().length).toBe(0)
    await go('home'); await go('appointments'); await click(byText('.appt button', 'Reschedule')); await click(byText('.move button', 'Move the visit'))
    expect(links().length).toBe(1); await followAll()
  })
})
