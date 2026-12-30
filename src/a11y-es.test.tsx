// @vitest-environment jsdom
/**
 * The same axe-core checks in Spanish, on every screen of every record each
 * demo account can open, plus checks that the page language follows the
 * setting so screen readers switch voice.
 */
import { describe, expect, it } from 'vitest'
import axe from 'axe-core'
import { routes } from './App'
import { personas } from './data/households'
import { $, chooseLanguage, go, mount, openRecord, signIn } from './test-helpers'

async function check(state: string) {
  const res = await axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false } },
  })
  expect(res.violations.map(v => `${v.id}: ${v.help} (${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')})`), state).toEqual([])
}

describe('accessibility in Spanish', () => {
  for (const p of personas) {
    it(`${p.id}: every screen of every record passes in Spanish`, async () => {
      await mount()
      await chooseLanguage('es')
      expect(document.documentElement.lang).toBe('es')
      expect($().querySelector('h1')?.textContent).toBe('Pruebe un portal del paciente como una de cuatro personas ficticias')
      await check(`${p.id} sign-in (es)`)
      await signIn(p.id)
      for (const a of p.access) {
        if (p.access.length > 1) await openRecord(a.recordId)
        for (const r of routes) {
          await go(r.id)
          expect($().querySelector('h1'), `${a.recordId}/${r.id} has a heading`).not.toBeNull()
          await check(`${p.id} / ${a.recordId} / ${r.id} (es)`)
        }
      }
    }, 90_000)
  }
})
