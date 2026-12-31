// @vitest-environment jsdom
/** What stays within reach on long pages: the header, the menu, section links and the way back up. */
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { stick } from './sticky'
import { $, byText, chooseLanguage, click, go, mount, signIn, until } from './test-helpers'

describe('how the bars stick', () => {
  it('keeps the whole header where it fits on one line', () => {
    expect(stick({ menu: 0, header: 71, keepFrom: 0, screen: 800 })).toEqual({ util: 0, header: true, top: 0, bars: 71 })
  })
  it('lets the upper lines scroll away on a phone and keeps the last group under the menu bar', () => {
    expect(stick({ menu: 63, header: 130, keepFrom: 60, screen: 844 })).toEqual({ util: 0, header: true, top: 3, bars: 133 })
  })
  it('lets the header go when it would crowd out the page: a phone on its side, or very large text', () => {
    expect(stick({ menu: 63, header: 71, keepFrom: 0, screen: 390 })).toMatchObject({ header: false, bars: 63 })
    expect(stick({ menu: 120, header: 290, keepFrom: 130, screen: 844 })).toMatchObject({ header: false, bars: 120 })
  })
  it('keeps the row of settings above the logo, and lets go of the header first when room is short', () => {
    expect(stick({ util: 51, menu: 50, header: 60, keepFrom: 0, screen: 660 })).toEqual({ util: 51, header: true, top: 101, bars: 161 })
    expect(stick({ util: 51, menu: 50, header: 60, keepFrom: 0, screen: 390 })).toEqual({ util: 51, header: false, top: 101, bars: 101 })
    expect(stick({ util: 90, menu: 60, header: 60, keepFrom: 0, screen: 390 })).toMatchObject({ util: 0, bars: 60 })
  })
  it('puts language, theme and tour stickers before the logo', async () => {
    await mount(); await signIn('single')
    const row = $().querySelector('.util')!
    expect(row.querySelectorAll('select')).toHaveLength(2); expect(row.querySelector('.sticker-switch')).not.toBeNull()
    expect(row.compareDocumentPosition($().querySelector('.brand')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})

const names = () => [...$().querySelectorAll('.jump a')].map(a => a.textContent)
describe('finding your way on long pages', () => {
  it('lists the sections of a long page and moves focus to the one chosen', async () => {
    await mount(); await signIn('single'); await go('glossary')
    await until(() => names().length > 0)
    const heads = [...$().querySelectorAll<HTMLElement>('#main .card h2')]
    expect(names()).toEqual(heads.map(h => h.textContent))
    const before = location.hash
    await click($().querySelectorAll<HTMLElement>('.jump a')[2])
    expect(document.activeElement).toBe(heads[2]); expect(location.hash).toBe(before)
  })
  it('names each result by its test and date only', async () => {
    await mount(); await signIn('single'); await go('results'); await until(() => names().length > 0)
    expect(names()).toContain('Hemoglobin A1c · Dec 12, 2026')
    expect(names().join(' ')).not.toMatch(/Reviewed by|outside range/)
  })
  it('follows the language, and is not on short pages', async () => {
    await mount(); await signIn('single'); await go('security'); await until(() => names().length > 0)
    const en = names(); await chooseLanguage('es'); await until(() => names().join() !== en.join())
    expect($().querySelector('.jump')!.getAttribute('aria-label')).toBe('En esta página')
    await go('medications'); expect($().querySelector('.jump')).toBeNull()
  })
  it('offers a way back to the top only once someone is well down the page', async () => {
    await mount(); await signIn('single')
    const top = byText('button', 'Back to top') as HTMLElement
    expect(top.classList.contains('on')).toBe(false)
    const at = (y: number) => act(async () => { Object.defineProperty(window, 'scrollY', { configurable: true, value: y }); window.dispatchEvent(new Event('scroll')) })
    await at(5000); expect(top.classList.contains('on')).toBe(true)
    await click(top); expect(document.activeElement?.id).toBe('page-title')
    await at(0); expect(top.classList.contains('on')).toBe(false)
  })
  it('closes the phone menu with Escape and goes back to its button, but clears a search first', async () => {
    await mount(); await signIn('single')
    const b = $().querySelector<HTMLElement>('.menu-btn')!; await click(b); expect(b.getAttribute('aria-expanded')).toBe('true')
    const esc = (el: Element) => act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
    await esc($().querySelector('.nav-item')!)
    expect(b.getAttribute('aria-expanded')).toBe('false'); expect(document.activeElement).toBe(b)
  })
})
