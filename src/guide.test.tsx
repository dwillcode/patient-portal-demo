// @vitest-environment jsdom
/** The guided tour: off until asked for, silent until Listen, and every stop still points at something real. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { existsSync } from 'node:fs'
import axe from 'axe-core'
import { endGuide } from './guide/guide'
import { PARTS, sentences, STOPS, TOURS, type StopId, type TourId } from './guide/stops'
import { audit } from './security/audit'
import { $, byText, chooseLanguage, click, go, mount, setValue, signIn, until, logDone } from './test-helpers'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const panel = () => q('.guide')
const title = () => q('#guide-title')?.textContent
const press = (name: string) => click(byText('.guide button', name))
const at = (id: keyof typeof STOPS) => until(() => title() === STOPS[id].title.en && !!q(`[data-stop=${id}]`) && document.activeElement?.id === 'guide-title')
const axeOk = async () => expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`)).toEqual([])
const start = async (tour: TourId = 'highlights') => { await mount(); await click(byText('button', 'Take the guided tour')); if (tour !== 'highlights') await click(q(`input[name=tour][value=${tour}]`)) }
const begin = async (who: 'single' | 'caregiver' | 'parent' = 'single') => { await start(); await signIn(who); await at('home') }
const ALL = Object.keys(STOPS) as StopId[]
/** The open stop: right place, right words, its own numbered button, and nothing for axe to find. */
const check = async (tour: TourId, id: StopId) => {
  await at(id)
  const n = TOURS[tour].indexOf(id) + 1
  expect(title(), id).toBe(STOPS[id].title.en)
  expect(q('.guide-where')!.textContent).toContain(`stop ${n} of ${TOURS[tour].length}`)
  expect(q(`[data-stop=${id}]`)!.getAttribute('aria-label')).toBe(`Tour stop ${n}: ${STOPS[id].title.en}`)
  expect(q('.guide .note'), id).toBeNull()
  for (const k of PARTS) expect(q('.guide-words')!.textContent!.replace(/\s+/g, ' ')).toContain(STOPS[id].say.en[k].slice(0, 12))
  await axeOk()
}

interface Said { text: string; lang: string; rate: number; onend?: () => void; onerror?: () => void }
let said: Said[], cancel: ReturnType<typeof vi.fn>
beforeEach(() => {
  said = []; cancel = vi.fn()
  vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; rate = 1; constructor(public text: string) {} })
  for (const k of ['play', 'pause'] as const) vi.spyOn(HTMLMediaElement.prototype, k).mockImplementation(async () => {})
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: (u: Said) => said.push(u), cancel } })
})
afterEach(async () => { await act(async () => endGuide()); vi.unstubAllGlobals(); Reflect.deleteProperty(window, 'speechSynthesis') })
const end = () => act(async () => { said.at(-1)!.onend!() })

describe('the script', () => {
  it('has every part in both languages, short enough to listen to, and links to files that exist', () => {
    for (const id of ALL) {
      const s = STOPS[id]
      for (const lang of ['en', 'es'] as const) {
        expect(s.say[lang].try.split(/\s+/).length, `${id} ${lang}`).toBeLessThanOrEqual(20)
        const words = PARTS.filter(k => k !== 'try').map(k => s.say[lang][k]).join(' ').split(/\s+/).length
        expect(words, `${id} ${lang}`).toBeGreaterThan(80); expect(words, `${id} ${lang}`).toBeLessThan(lang === 'en' ? 150 : 165)
        for (const k of PARTS) for (const line of sentences(s.say[lang][k])) expect(line, `${id} ${lang}`).toMatch(/^[A-ZÁÉÍÓÚ¿"0-9].{8,}[.?!]$/)
      }
      for (const f of Object.values(s.proof)) expect(existsSync(f), f).toBe(true)
    }
    // Every stop is on a tour, except the one on the sign-in page.
    expect(ALL.filter(id => !Object.values(TOURS).some(t => t.includes(id)))).toEqual(['accounts'])
  })
})

describe('the guide', () => {
  it('is not there until someone turns it on, and leaves nothing behind when turned off', async () => {
    await mount(); await signIn('single'); await go('results')
    expect(panel()).toBeNull(); expect(q('.stop')).toBeNull(); expect(q('.stop-spot')).toBeNull()
    await go('about'); await click(byText('button', 'Take the guided tour')); await at('home')
    await click(byText('.guide button', 'Turn the guide off'))
    await until(() => !panel())
    expect(q('.stop')).toBeNull(); expect(document.activeElement?.id).toBe('page-title')
  })
  it('visits every stop in order with Next, in silence, with focus on each title', async () => {
    await begin()
    for (const [i, id] of TOURS.highlights.entries()) { await check('highlights', id); if (i < 5) await press('Next') }
    expect(said).toHaveLength(0)
    await press('Finish'); await until(() => !panel())
    expect(document.activeElement?.getAttribute('data-stop')).toBe('log')
  }, 30_000)
  it('shows the stickers from the top of any page, without opening anything or leaving the page', async () => {
    await mount(); await signIn('single'); await go('results')
    const flip = q('.sticker-switch')!
    expect(q('[data-stop]')).toBeNull(); expect(flip.getAttribute('aria-pressed')).toBe('false')
    await click(flip)
    expect(flip.getAttribute('aria-pressed')).toBe('true'); expect(q('.guide')).toBeNull(); expect(location.hash).toContain('results')
    await until(() => /This page has [12]/.test(q('.toasts')?.textContent ?? ''))
    await axeOk()
    await click(q('[data-stop=results]')); await at('results')
    expect(q('.guide-words')!.textContent).toContain('Try it here. Turn on Easy-read notes')
    await click(flip); expect(q('[data-stop], .guide')).toBeNull()
  })
  it('closes with Escape, back to the numbered button, which opens it again', async () => {
    await begin()
    await act(async () => { q('#guide-title')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
    await until(() => !panel()); expect(document.activeElement).toBe(q('[data-stop=home]'))
    await click(q('[data-stop=home]')); await at('home')
    expect(q('#guide-rest')!.hidden).toBe(true); await press('Why it works this way'); expect(q('#guide-rest')!.hidden).toBe(false)
  })
  it('closes when the visitor goes to another page, and keeps the stickers on', async () => {
    await begin(); await go('billing'); await until(() => !panel())
    expect(q('.sticker-switch')!.getAttribute('aria-pressed')).toBe('true')
  })
  it('plays a silent clip of the thing to try, with a pause that sticks, and holds still when less motion is asked for', async () => {
    const clip = () => q('.guide-clip video') as HTMLVideoElement
    await begin()
    expect(clip().getAttribute('src')).toBe('./stops/home.en.mp4'); expect(clip().muted).toBe(true); expect(clip().getAttribute('aria-hidden')).toBe('true')
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
    await press('Pause clip'); await press('Next'); await at('results')
    expect(byText('.guide button', 'Play clip')).toBeTruthy()
    await press('Play clip'); expect(byText('.guide button', 'Pause clip')).toBeTruthy()
    await act(async () => { document.documentElement.classList.add('reduce-motion'); await Promise.resolve() })
    await until(() => !!byText('.guide button', 'Play clip'))
    document.documentElement.classList.remove('reduce-motion')
  })
  it('shows a short tip for a sticker that has keyboard focus or the mouse, and Escape hides only the tip', async () => {
    await mount(); await signIn('single'); await go('results'); await click(q('.sticker-switch'))
    const sticker = q('[data-stop=results]')!, tip = document.getElementById(sticker.getAttribute('aria-describedby')!)!
    expect(tip.textContent).toContain(STOPS.results.say.en.what); expect(tip.hidden).toBe(true)
    const over = new MouseEvent('pointerover', { bubbles: true }); Object.defineProperty(over, 'pointerType', { value: 'mouse' })
    await act(async () => { sticker.dispatchEvent(over) }); expect(tip.hidden).toBe(false)
    await act(async () => { sticker.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })) })
    expect(tip.hidden).toBe(true); expect(q('[data-stop=results]')).not.toBeNull()
  })
  it('says so when a stop is not on the open record, and still tells its story', async () => {
    await begin('caregiver'); await press('Next'); await press('Next')
    await until(() => !!q('.guide .note'), 3000)
    expect(q('.guide .note')!.textContent).toContain("Jordan Rivera's account")
    expect(title()).toBe(STOPS.prep.title.en)
  })
  it('starts again after signing out, and records nothing about itself', async () => {
    await begin(); await press('Next'); await at('results')
    await logDone()
    expect(JSON.stringify(audit.list())).not.toMatch(/guide|tour/i)
    await click(byText('button', 'Sign out')); await until(() => !!q('.signin'))
    expect(byText('button', 'Turn the guide off')).toBeTruthy()
    await signIn('single'); await at('home')
  })
})

describe('the other tours', () => {
  it('goes through the Accessibility tour from one account', async () => {
    await start('access'); expect(q('#guide-about')!.textContent).toContain("Jordan Rivera's account")
    await signIn('single')
    for (const [i, id] of TOURS.access.entries()) { await check('access', id); if (i < 5) await press('Next') }
  }, 30_000)
  it('goes through the Security tour, and keeps the place while the visitor changes account', async () => {
    await start('security'); expect(q('#guide-about')!.textContent).toContain("Evelyn Bell's account")
    await signIn('sharing')
    for (const id of TOURS.security.slice(0, 4)) { await check('security', id); await press('Next') }
    await until(() => !!q('.guide .note'))
    expect(q('.guide .note')!.textContent).toContain("Alicia Moreno's account. That account looks after four children")
    // Closing the panel on the way out doesn't lose the place.
    await press('Close'); await until(() => !panel())
    await click(byText('button', 'Sign out')); await until(() => !!q('.signin'))
    expect(q('#guide-about')!.textContent).toContain("Alicia Moreno's account")
    await signIn('parent'); await check('security', 'family')
    // Nothing more is waiting, so the next sign-out starts the tour over.
    await click(byText('button', 'Sign out')); await until(() => !!q('.signin'))
    expect(q('#guide-about')!.textContent).toContain("Evelyn Bell's account")
  }, 30_000)
  it('offers the other tours at the end, and from How it was built', async () => {
    await begin(); for (let i = 0; i < 5; i++) await press('Next')
    await at('log'); await press('Accessibility'); await at('settings')
    expect(q('.guide-where')!.textContent).toContain('Accessibility, stop 1 of 6')
    await go('about'); await click(q('input[name=tour][value=highlights]')); await axeOk()
    await click(byText('button', 'Start this tour')); await at('home')
  })
  it('marks a stop from another tour with a plus, and leads back to the same place', async () => {
    await begin(); await press('Next'); await at('results')
    const extra = q('[data-stop=chart]')!
    expect(extra.textContent).toBe('+'); expect(extra.getAttribute('aria-label')).toBe('Extra stop: A chart in words')
    await click(extra); await at('chart'); expect(byText('.guide button', 'Next')).toBeFalsy()
    await press('Back to the tour'); await at('results')
  })
  it('has a stop on the sign-in page, which makes way for the tour', async () => {
    await start(); expect(panel()).toBeNull()
    await click(q('[data-stop=accounts]')); await until(() => title() === STOPS.accounts.title.en)
    await axeOk(); await press('Listen'); expect(said).toHaveLength(1)
    await press('Close'); await until(() => !panel()); expect(document.activeElement).toBe(q('[data-stop=accounts]'))
    await click(q('[data-stop=accounts]')); await until(() => !!panel())
    await signIn('single'); await at('home')
  })
  it('works in Spanish on every stop', async () => {
    await start('access'); await chooseLanguage('es'); await signIn('single')
    for (const [i, id] of TOURS.access.entries()) {
      await until(() => title() === STOPS[id].title.es && !!q(`[data-stop=${id}]`)); expect(title()).toBe(STOPS[id].title.es); await axeOk()
      if (i < 5) await press('Siguiente')
    }
  }, 30_000)
})

describe('the voice', () => {
  it('reads one sentence at a time, highlights it, pauses where it was, and keeps going on Next', async () => {
    await begin()
    await press('Listen')
    const lines = PARTS.flatMap(k => sentences(STOPS.home.say.en[k]))
    expect(said[0].text).toBe(lines[0]); expect(q('.said-now')!.textContent).toBe(lines[0])
    await end(); expect(said[1].text).toBe(lines[1]); expect(q('.said-now')!.textContent).toBe(lines[1])
    await press('Pause voice'); expect(cancel).toHaveBeenCalled(); expect(q('.said-now')).toBeNull()
    await end(); expect(said).toHaveLength(2)
    await press('Keep listening'); expect(said[2].text).toBe(lines[1])
    await setValue(q('select[name=guide-speed]') as HTMLSelectElement, '1.5'); expect(said[3]).toMatchObject({ text: lines[1], rate: 1.5 })
    await press('Next'); await at('results'); await until(() => said.length > 4)
    expect(said[4].text).toBe(sentences(STOPS.results.say.en.what)[0])
  })
  it('stops for a new language and then reads in it', async () => {
    await begin(); await press('Listen'); await chooseLanguage('es')
    expect(q('.said-now')).toBeNull()
    await axeOk(); await press('Escuchar')
    expect(said.at(-1)).toMatchObject({ text: sentences(STOPS.home.say.es.what)[0] }); expect(said.at(-1)!.lang).toMatch(/^es/)
  })
  it('stops when something else starts talking or the panel closes', async () => {
    await begin(); await press('Listen')
    await act(async () => { said[0].onerror!() }); expect(byText('.guide button', 'Listen')).toBeTruthy()
    await press('Listen'); cancel.mockClear(); await press('Close'); await until(() => !panel()); expect(cancel).toHaveBeenCalled()
  })
  it('leaves out the voice controls where the browser has no voice', async () => {
    Reflect.deleteProperty(window, 'speechSynthesis')
    await begin(); expect(byText('.guide button', 'Listen')).toBeFalsy(); expect(panel()!.textContent).toContain("can't read aloud")
  })
  it('counts listening as being here, and only listening', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] })
    try {
      await begin(); await press('Listen')
      const pass = (min: number) => act(async () => { for (let s = 0; s < min * 60; s += 5) vi.advanceTimersByTime(5000) })
      await pass(12); expect(q('[role=alertdialog]')).toBeNull()
      await press('Pause voice'); await pass(4.7)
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
