// @vitest-environment jsdom
/** Results and records people can read: the chart as a table, copies to take away, summaries aloud, reading settings. */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import axe from 'axe-core'
import { setNeeds, setSharing } from './choices'
import { personaById, records } from './data/households'
import { summaries } from './data/summaries'
import { dataEs } from './i18n/data-es'
import en from './i18n/en'
import { plainText } from './plain-text'
import { PARTS } from './portable'
import { applyPrefs, defaultPrefs, loadPrefs, savePrefs } from './prefs'
import { $, byText, chooseLanguage, click, go, mount, openRecord, signIn, until } from './test-helpers'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const start = async (who: 'single' | 'caregiver' | 'parent' = 'single') => { await mount(); await signIn(who) }
const axeOk = async () => expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([])
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); applyPrefs(defaultPrefs()) })

const saved = () => {
  const files: { name: string; blob: Blob }[] = []
  let blob: Blob
  URL.createObjectURL = vi.fn((b: Blob) => { blob = b; return 'blob:x' }) as never; URL.revokeObjectURL = vi.fn()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { files.push({ name: this.download, blob }) })
  return files
}

describe('the A1c chart', () => {
  it('says which way it is going, and shows every value on the chart in a table', async () => {
    await start(); await go('results')
    expect(q('.trend-say')!.textContent).toBe('The number went down, from 7.9% in December 2025 to 6.6% in December 2026. The latest is under the goal of 7%.')
    expect(q('.trend-table')).toBeNull()
    await click(byText('button', 'Show as a table'))
    const rows = [...$().querySelectorAll('.trend-table tbody tr')].map(r => [...r.children].map(c => c.textContent))
    expect(rows).toHaveLength($().querySelectorAll('.trend .dot').length)
    expect(rows[0]).toEqual(['December 2025', '7.9%', 'Not under 7%'])
    expect(rows.at(-1)).toEqual(['December 2026', '6.6%', 'Under 7%'])
    await axeOk()
  })
  it('opens from Home with focus on the table', async () => {
    await start(); expect(q('.hero-chart a')!.getAttribute('href')).toBe('#results/a1c-table')
    await go('results/a1c-table')
    await until(() => document.activeElement?.matches('.trend-table') ?? false)
  })
})

describe('copies to take away', () => {
  it('downloads plain text with only the chosen parts', async () => {
    const files = saved()
    await start(); await go('record/download')
    for (const p of PARTS) if (p !== 'allergies' && p !== 'visits') await click(q(`input[name=part][value=${p}]`))
    await click(byText('button', 'Download plain text'))
    expect(files[0].name).toBe('health-record.txt')
    const text = await new Promise<string>(ok => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsText(files[0].blob) })
    expect(text).toContain('\r\n\r\nALLERGIES\r\n- ')
    expect(text).toContain('Annual physical, Oct 2, 2026, Dr. Amara Okafor')
    expect(text).toContain('Demo with made-up data')
    expect(text).not.toMatch(/OFM-|MEDICINES|undefined|\[object/)
  })
  it("leaves out a teen's private parts, even when asked", async () => {
    const text = plainText({ data: records.lucas, access: personaById('parent').access.find(a => a.recordId === 'lucas')!, parts: [...PARTS], appointments: records.lucas.appointments, observations: [], practice: { name: 'Clinic', phone: '1' }, t: en })
    expect(text).toContain('IMMUNIZATIONS')
    expect(text).not.toMatch(/ALLERGIES|CONDITIONS|MEDICINES|TEST RESULTS|VISIT SUMMARIES/)
  })
  it('starts in large print for someone who saved that need, and stops when they leave the page', async () => {
    await start(); await act(async () => { setNeeds('jordan', { largePrint: true }) })
    for (const r of ['record/download', 'appointments/summary-a3']) {
      await go(r)
      expect((q('input[name=large-print]') as HTMLInputElement).checked, r).toBe(true)
      expect(document.documentElement.classList.contains('print-large'), r).toBe(true)
      await go('home'); expect(document.documentElement.classList.contains('print-large')).toBe(false)
    }
  })
  it("doesn't show that need to a caregiver who can't see visits", async () => {
    await start('caregiver'); await act(async () => { setNeeds('evelyn', { largePrint: true }); setSharing('evelyn', 'usr-marcus', { hidden: ['appointments'] }) })
    await openRecord('evelyn'); await go('record/download')
    expect((q('input[name=large-print]') as HTMLInputElement).checked).toBe(false)
  })
})

describe('visit summaries', () => {
  it('has a short version for each, in both languages', async () => {
    for (const [id, s] of Object.entries(summaries)) if (s !== 'hidden') {
      expect(s.easy.length, id).toBeGreaterThan(2)
      for (const e of s.easy) { expect(e.split(/[.] /).every(x => x.split(' ').length <= 16), e).toBe(true); expect(dataEs[e], e).toBeTruthy() }
    }
  })
  it('reads the summary aloud, stops when the words change, and reads the doctor’s note in English on a Spanish page', async () => {
    const said: { text: string; lang: string }[] = [], cancel = vi.fn()
    vi.stubGlobal('SpeechSynthesisUtterance', class { lang = ''; rate = 1; constructor(public text: string) {} })
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { speak: (u: { text: string; lang: string }) => said.push(u), cancel } })
    await start(); await go('appointments/summary-a3')
    const read = () => $().querySelectorAll<HTMLElement>('.read-aloud')
    expect(read()[0].getAttribute('aria-label')).toBe('Read aloud: Visit summary')
    await click(read()[0])
    expect(said[0].text).toContain('What was decided'); expect(said[0].text).toContain('call or text 911')
    cancel.mockClear(); await click(q('input[name=easy]'))
    expect(cancel).toHaveBeenCalled(); expect(read()[0].getAttribute('aria-pressed')).toBe('false')
    expect(q('ul.easy')!.children).toHaveLength(4)
    await click(read()[0]); expect(said[1].text).toContain('You had two shots'); expect(said[1].text).not.toContain('What was decided')
    await chooseLanguage('es')
    expect(q('ul.easy')!.textContent).toContain('Le pusieron dos vacunas')
    await click(read()[0]); await click(read()[1])
    expect(said.slice(2).map(s => s.lang.slice(0, 2))).toEqual(['es', 'en'])
    await axeOk()
    Reflect.deleteProperty(window, 'speechSynthesis')
  })
})

describe('reading settings', () => {
  it('apply at once, are kept, and go back with the rest', async () => {
    await start(); await go('settings')
    await click(q('input[name=line-space][value=most]')); await click(q('input[name=wideLetters]')); await click(q('input[name=narrow]'))
    const root = document.documentElement
    expect([root.dataset.lines, root.classList.contains('wide-letters'), root.classList.contains('narrow')]).toEqual(['most', true, true])
    await axeOk()
    await click(byText('button', 'Reset to defaults'))
    expect([root.dataset.lines, root.classList.contains('wide-letters'), root.classList.contains('narrow')]).toEqual(['normal', false, false])
  })
  it('keep settings saved before these existed, and ignore bad values', () => {
    savePrefs('u', { ...defaultPrefs(), textScale: 1.5, lines: 'huge' as never, narrow: 'yes' as never })
    expect(loadPrefs('u')).toMatchObject({ textScale: 1.5, lines: 'normal', narrow: false })
    localStorage.setItem('ppd.prefs.old', '{"textScale":2}')
    expect(loadPrefs('old')).toMatchObject({ textScale: 2, lines: 'normal', wideLetters: false })
  })
})
