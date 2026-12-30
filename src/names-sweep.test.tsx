// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { $, byText, chooseLanguage, click, go, mount, openRecord, signIn } from './test-helpers'
import { personaById, records } from './data/households'

const ROUTES = ['helper', 'appointments/video-a2', 'appointments/video-sm1', 'record/outside', 'record/readings', 'choices', 'appointments', 'appointments/new', 'appointments/prep-a1', 'appointments/prep-eb1', 'appointments/checkin-a1', 'appointments/checkin-eb1', 'appointments/checkin-sm1', 'appointments/summary-a3', 'appointments/summary-a4', 'appointments/summary-eb2', 'appointments/summary-am1', 'appointments/summary-sm2', 'appointments/summary-mm1', 'appointments/summary-sc1', 'billing/pay', 'billing/estimate', 'record/download', 'record/share', 'messages', 'messages/new', 'care-team', 'results', 'medications', 'billing', 'record', 'settings', 'security', 'about']
/** Links can't sit inside controls or other links, and message text is shown exactly as written. */
const PLAIN = 'a, button, select, textarea, .bubble p, .sr, .toasts, .side'

/** Text on screen that names someone on this account without linking the name. */
function unlinked(ids: string[]) {
  if (!ids.length) return []
  const names = new RegExp(`\\b(${ids.map(id => records[id].patient.preferred).join('|')})\\b`)
  const walk = document.createTreeWalker($(), NodeFilter.SHOW_TEXT)
  const out: string[] = []
  while (walk.nextNode()) {
    const n = walk.currentNode
    if (names.test(n.textContent ?? '') && !n.parentElement!.closest(PLAIN)) out.push(n.parentElement!.textContent!)
  }
  return out
}

describe('every patient name in page text is a link', () => {
  for (const persona of ['single', 'caregiver', 'parent', 'coparent', 'sharing', 'teen'] as const) for (const lang of ['en', 'es'] as const) {
    it(`${persona}, ${lang}`, async () => {
      await mount()
      await signIn(persona)
      if (lang === 'es') await chooseLanguage('es')
      const ids = personaById(persona).access.map(a => a.recordId)
      const missed: string[] = []
      for (const id of ids) {
        if (ids.length > 1) await openRecord(id)
        await go('home')
        missed.push(...unlinked(ids.filter(x => x !== id && records[x].patient.preferred !== records[id].patient.preferred)).map(s => `${id} home: ${s}`))
        for (const route of ROUTES) {
          await go(route)
          if (route === 'results') for (const b of $().querySelectorAll('.panel-head[aria-expanded="false"]')) await click(b)
          missed.push(...unlinked(ids).map(s => `${id} ${route}: ${s}`))
          for (const a of $().querySelectorAll('a.name-link')) expect(a.closest('button') ?? a.querySelector('a, button')).toBeNull()
        }
        for (const th of [...$().querySelectorAll('.thread-btn')]) { await click(th); missed.push(...unlinked(ids)) }
      }
      expect([...new Set(missed)]).toEqual([])
    }, 30_000)
  }

  it('does not read out a date of birth on a one-person account, where it is hidden', async () => {
    await mount()
    await signIn('single')
    await go('record')
    const links = [...$().querySelectorAll('a.name-link')]
    expect(links.map(a => a.textContent)).toContain('Jordan Rivera')
    expect(links.some(a => a.hasAttribute('aria-label'))).toBe(false)
  })

  it('names both people on a message sent for someone else', async () => {
    await mount()
    await signIn('parent')
    await openRecord('sofia')
    await go('messages')
    await click($().querySelector('.thread-btn'))
    const from = byText('.b-meta', 'Alicia Moreno for Sofia')!
    expect([...from.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(['#home?for=alicia', '#home?for=sofia'])
  })
})
