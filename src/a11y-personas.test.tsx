// @vitest-environment jsdom
/**
 * axe-core (WCAG 2.0/2.1 A and AA plus best practice) on every screen of
 * every record that each demo account can open, including the record
 * switcher, the whose-record banner and the limited-access screen.
 */
import { describe, expect, it } from 'vitest'
import axe from 'axe-core'
import { routes } from './App'
import { personas } from './data/households'
import { $, go, mount, openRecord, signIn } from './test-helpers'

async function check(state: string) {
  const res = await axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false } },
  })
  expect(res.violations.map(v => `${v.id}: ${v.help} (${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')})`), state).toEqual([])
}

describe('accessibility for every account and record', () => {
  document.documentElement.lang = 'en'
  for (const p of personas) {
    it(`${p.title}: every screen of every record passes`, async () => {
      await mount()
      await go('home')
      await check(`${p.id} sign-in`)
      await signIn(p.id)
      for (const a of p.access) {
        if (p.access.length > 1) await openRecord(a.recordId)
        for (const r of routes) {
          await go(r.id)
          expect($().querySelector('h1'), `${a.recordId}/${r.id} has a heading`).not.toBeNull()
          await check(`${p.id} / ${a.recordId} / ${r.id}`)
        }
      }
    }, 60_000)
  }
})
