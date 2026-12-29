// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { $, chooseLanguage, click, go, mount, openRecord, signIn } from './test-helpers'
import { personaById, records } from './data/households'
import { routes } from './App'
import { findTerms, glossary } from './i18n/glossary'
import { languages, type Lang } from './i18n'

/** A definition button can't sit inside these. */
const CANT_MARK = 'a, button, select, textarea, svg, .bubble p, .sr, .toasts, .side'
/** Codes and log values, not words. */
const CODES = '.cipher, .mono, .hash, .toasts'
/** Everyday short forms, the state in an address, and ID. */
const EVERYDAY = new Set(['AM', 'PM', 'OH', 'ID'])
const ABBR = /[A-Za-z]*[A-Z]{2,}[A-Za-z0-9]*(?:-\d+)?|\be[A-Z]{2,}|\b(?:mg|mcg|mmHg|bpm|lb|g|mmol|mIU|mL)\b(?:\/[A-Za-z0-9./²]*[A-Za-z0-9²])?/g

const btn = (id: string) => $().querySelector<HTMLButtonElement>(`main .term-btn[data-term="${id}"]`)!
const box = () => $().querySelector('.term-def')

function check(lang: Lang, where: string, undefinedHere: Set<string>, unmarked: Set<string>) {
  const walk = document.createTreeWalker($(), NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const text = walk.currentNode.textContent!, p = walk.currentNode.parentElement!
    if (p.closest(CODES) || p.closest('.glossary')) continue
    // Take out everything the glossary knows; no abbreviation may be left.
    const rest = findTerms(text, lang).filter(x => !x.id).map(x => x.text).join(' ')
    for (const [m] of rest.matchAll(ABBR)) if (!EVERYDAY.has(m)) undefinedHere.add(`${where}: ${m}`)
    if (p.closest(CANT_MARK) || where.endsWith('glossary')) continue
    const section = p.closest('.card, .hero, .page-head, .prep-notices')
    for (const x of findTerms(text, lang)) if (x.id && !section?.querySelector(`[data-term="${x.id}"]`)) unmarked.add(`${where}: ${x.text}`)
  }
}

describe('definitions', () => {
  it('has a definition for every entry in every language', () => {
    for (const g of glossary) for (const lang of Object.keys(languages) as Lang[]) {
      const def = g.loinc ? languages[lang].dict.explain.measures[g.loinc] : g[lang].def
      expect(def, `${g.id} ${lang}`).toBeTruthy()
    }
    expect(new Set(glossary.map(g => g.id)).size).toBe(glossary.length)
  })

  for (const persona of ['single', 'caregiver', 'parent', 'sharing'] as const) for (const lang of ['en', 'es'] as const) {
    it(`every abbreviation is defined, and marked once per section: ${persona}, ${lang}`, async () => {
      await mount()
      await signIn(persona)
      if (lang === 'es') await chooseLanguage('es')
      const missing = new Set<string>(), unmarked = new Set<string>()
      for (const a of personaById(persona).access) {
        if (personaById(persona).access.length > 1) await openRecord(a.recordId)
        for (const r of [...routes.map(r => r.id), 'appointments/new', 'messages/new', 'billing/pay', 'billing/estimate', 'record/download', 'record/share', 'record/outside', 'record/readings', 'appointments/video-a2', 'appointments/video-sm1', ...records[a.recordId].appointments.filter(v => v.status === 'Completed').map(v => `appointments/summary-${v.id}`)]) {
          await go(r)
          for (const b of $().querySelectorAll('.panel-head[aria-expanded="false"]')) await click(b)
          check(lang, `${a.recordId} ${r}`, missing, unmarked)
          for (const s of $().querySelectorAll('.card, .hero')) {
            const ids = [...s.querySelectorAll('[data-term]')].map(b => b.getAttribute('data-term'))
            expect(new Set(ids).size, `${r}: ${ids}`).toBe(ids.length)
          }
          expect($().querySelector('button .term-btn, a .term-btn')).toBeNull()
        }
      }
      expect([...missing]).toEqual([])
      expect([...unmarked]).toEqual([])
    }, 30_000)
  }

  it('opens from the button, is announced, and closes with Escape or by moving on', async () => {
    await mount()
    await signIn('single')
    const a1c = btn('a1c')
    expect(a1c.closest('h1')?.textContent).toBe('Your A1c is down to 6.6%')
    expect(a1c.getAttribute('aria-expanded')).toBe('false')
    await click(a1c)
    expect(a1c.getAttribute('aria-expanded')).toBe('true')
    expect(box()?.textContent).toBe('A1c: Average blood sugar over the past 2 to 3 months.')
    const live = document.getElementById(a1c.getAttribute('aria-controls')!)!
    expect(live.getAttribute('aria-live')).toBe('polite')
    expect(live.contains(box())).toBe(true)
    await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
    expect(box()).toBeNull()
    await click(a1c)
    await act(async () => { $().querySelector<HTMLElement>('.hero .btn')!.focus() })
    expect(box()).toBeNull()
  })

  it('switches a definition to Spanish', async () => {
    await mount()
    await signIn('single')
    await chooseLanguage('es')
    await go('record')
    await click(btn('bmi'))
    expect(box()?.textContent).toMatch(/^IMC: Índice de masa corporal/)
  })

  it('lists every term on the Glossary page, including on a limited record', async () => {
    await mount()
    await signIn('parent')
    await openRecord('lucas')
    await go('glossary')
    expect($().querySelector('h1')?.textContent).toBe('Glossary')
    expect($().querySelectorAll('.glossary > div')).toHaveLength(glossary.length)
    expect($().querySelector('[data-entry="a1c"]')?.textContent).toContain('Average blood sugar')
    expect($().querySelector('main .term-btn')).toBeNull()
  })
})
