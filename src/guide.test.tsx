// @vitest-environment jsdom
/** The guided tour: off until asked for, silent until Play, and every stop still points at something real. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { existsSync } from 'node:fs'
import axe from 'axe-core'
import { endGuide } from './guide/guide'
import { PARTS, sentences, STOPS, TOUR } from './guide/stops'
import { audit } from './security/audit'
import { $, byText, chooseLanguage, click, go, mount, setValue, signIn, until } from './test-helpers'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const panel = () => q('.guide')
const title = () => q('#guide-title')?.textContent
const press = (name: string) => click(byText('.guide button', name))
const at = (id: keyof typeof STOPS) => until(() => title() === STOPS[id].title.en && !!q(`[data-stop=${id}]`) && document.activeElement?.id === 'guide-title')
const axeOk = async () => expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`)).toEqual([])
const begin = async (who: 'single' | 'caregiver' | 'parent' = 'single') => { await mount(); await click(byText('button', 'Take the guided tour')); await signIn(who); await at('home') }

interface Said { text: string; lang: string; rate: number; onend?: () => void; onerror?: () => void }
let said: Said[], cancel: ReturnType<typeof vi.fn>
beforeEach(() => {
  said = []; cancel = vi.fn()
  vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; rate = 1; constructor(public text: string) {} })
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: (u: Said) => said.push(u), cancel } })
})
afterEach(async () => { await act(async () => endGuide()); vi.unstubAllGlobals(); Reflect.deleteProperty(window, 'speechSynthesis') })
const end = () => act(async () => { said.at(-1)!.onend!() })

describe('the script', () => {
  it('has every part in both languages, short enough to listen to, and links to files that exist', () => {
    for (const id of TOUR) {
      const s = STOPS[id]
      for (const lang of ['en', 'es'] as const) {
        const words = PARTS.map(k => s.say[lang][k]).join(' ').split(/\s+/).length
        expect(words, `${id} ${lang}`).toBeGreaterThan(80); expect(words, `${id} ${lang}`).toBeLessThan(145)
        for (const k of PARTS) for (const line of sentences(s.say[lang][k])) expect(line, `${id} ${lang}`).toMatch(/^[A-ZÁÉÍÓÚ¿"0-9].{8,}[.?!]$/)
      }
      for (const f of Object.values(s.proof)) expect(existsSync(f), f).toBe(true)
    }
    expect(TOUR).toHaveLength(Object.keys(STOPS).length)
  })
})

describe('the guide', () => {
  it('is not there until someone turns it on, and leaves nothing behind when turned off', async () => {
    await mount(); await signIn('single'); await go('results')
    expect(panel()).toBeNull(); expect(q('.stop')).toBeNull(); expect(q('.with-stop')).toBeNull()
    await go('about'); await click(byText('button', 'Take the guided tour')); await at('home')
    await click(byText('.guide button', 'Turn the guide off'))
    await until(() => !panel())
    expect(q('.stop')).toBeNull(); expect(document.activeElement?.id).toBe('page-title')
  })
  it('visits every stop in order with Next, in silence, with focus on each title', async () => {
    await begin()
    for (const [i, id] of TOUR.entries()) {
      await at(id)
      expect(q('.guide-where')!.textContent).toContain(`Stop ${i + 1} of 6`)
      expect(q(`[data-stop=${id}]`)!.getAttribute('aria-label')).toBe(`Tour stop ${i + 1}: ${STOPS[id].title.en}`)
      expect(q('.guide .note')).toBeNull()
      for (const k of PARTS) expect(q('.guide-words')!.textContent!.replace(/\s+/g, ' ')).toContain(STOPS[id].say.en[k].slice(0, 12))
      await axeOk()
      if (i < 5) await press('Next')
    }
    expect(said).toHaveLength(0)
    await press('Finish'); await until(() => !panel())
    expect(document.activeElement?.getAttribute('data-stop')).toBe('log')
  }, 30_000)
  it('closes with Escape, back to the numbered button, which opens it again', async () => {
    await begin()
    await act(async () => { q('#guide-title')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
    await until(() => !panel()); expect(document.activeElement).toBe(q('[data-stop=home]'))
    await click(q('[data-stop=home]')); await at('home')
    await press('Make small'); expect(q('#guide-body')!.hidden).toBe(true); expect(byText('.guide button', 'Next')).toBeTruthy()
  })
  it('says so when a stop is not on the open record, and still tells its story', async () => {
    await begin('caregiver'); await press('Next'); await press('Next')
    await until(() => !!q('.guide .note'), 3000)
    expect(q('.guide .note')!.textContent).toContain("Jordan Rivera's account")
    expect(title()).toBe(STOPS.prep.title.en)
  })
  it('starts again after signing out, and records nothing about itself', async () => {
    await begin(); await press('Next'); await at('results')
    expect(JSON.stringify(audit.list())).not.toMatch(/guide|tour/i)
    await click(byText('button', 'Sign out')); await until(() => !!q('.signin'))
    expect(byText('button', 'Turn the guide off')).toBeTruthy()
    await signIn('single'); await at('home')
  })
})

describe('the voice', () => {
  it('reads one sentence at a time, highlights it, pauses where it was, and keeps going on Next', async () => {
    await begin()
    await press('Play')
    const lines = PARTS.flatMap(k => sentences(STOPS.home.say.en[k]))
    expect(said[0].text).toBe(lines[0]); expect(q('.said-now')!.textContent).toBe(lines[0])
    await end(); expect(said[1].text).toBe(lines[1]); expect(q('.said-now')!.textContent).toBe(lines[1])
    await press('Pause'); expect(cancel).toHaveBeenCalled(); expect(q('.said-now')).toBeNull()
    await end(); expect(said).toHaveLength(2)
    await press('Keep playing'); expect(said[2].text).toBe(lines[1])
    await setValue(q('select[name=guide-speed]') as HTMLSelectElement, '1.5'); expect(said[3]).toMatchObject({ text: lines[1], rate: 1.5 })
    await press('Next'); await at('results'); await until(() => said.length > 4)
    expect(said[4].text).toBe(sentences(STOPS.results.say.en.what)[0])
  })
  it('stops for a new language and then reads in it', async () => {
    await begin(); await press('Play'); await chooseLanguage('es')
    expect(q('.said-now')).toBeNull()
    await axeOk(); await press('Reproducir')
    expect(said.at(-1)).toMatchObject({ text: sentences(STOPS.home.say.es.what)[0] }); expect(said.at(-1)!.lang).toMatch(/^es/)
  })
  it('stops when something else starts talking or the panel closes', async () => {
    await begin(); await press('Play')
    await act(async () => { said[0].onerror!() }); expect(byText('.guide button', 'Play')).toBeTruthy()
    await press('Play'); cancel.mockClear(); await press('Close'); await until(() => !panel()); expect(cancel).toHaveBeenCalled()
  })
  it('leaves out the voice controls where the browser has no voice', async () => {
    Reflect.deleteProperty(window, 'speechSynthesis')
    await begin(); expect(byText('.guide button', 'Play')).toBeFalsy(); expect(panel()!.textContent).toContain("can't read aloud")
  })
  it('counts listening as being here, and only listening', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    try {
      await begin(); await press('Play')
      const pass = (min: number) => act(async () => { for (let s = 0; s < min * 60; s += 5) vi.advanceTimersByTime(5000) })
      await pass(12); expect(q('[role=alertdialog]')).toBeNull()
      await press('Pause'); await pass(4.7)
      await until(() => !!q('[role=alertdialog]')); expect(panel()!.hasAttribute('inert')).toBe(true)
    } finally { vi.useRealTimers() }
  })
  it('lets Escape close an open definition without closing the panel', async () => {
    await begin(); await press('Next'); await press('Next'); await at('prep')
    const term = q('.guide .term-btn')!; await click(term); expect(term.getAttribute('aria-expanded')).toBe('true')
    await act(async () => { term.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
    expect(panel()).not.toBeNull(); expect(term.getAttribute('aria-expanded')).toBe('false')
  })
})
