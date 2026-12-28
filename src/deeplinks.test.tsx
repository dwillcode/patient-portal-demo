// @vitest-environment jsdom
/**
 * Home tiles: each says what tapping it does, links straight to a single
 * item where there is one, shows whose record it's about, and holds no
 * controls inside it. Deep links open the right record and focus the item.
 */
import { describe, expect, it } from 'vitest'
import axe from 'axe-core'
import { act } from 'react'
import { $, chooseLanguage, click, go, mount, openRecord, signIn, until, wait } from './test-helpers'
import { parseHash, link } from './nav'
import { audit } from './security/audit'

const tiles = () => [...$().querySelectorAll<HTMLAnchorElement>('.grid4 a.tile')]
const nameOf = (el: Element) => (el.getAttribute('aria-labelledby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim()
const hashOf = (a: HTMLAnchorElement) => a.getAttribute('href')!.slice(1)
const tileFor = (label: string) => tiles().find(a => a.querySelector('.tile-k')?.textContent === label)!
const current = () => $().querySelector('.sw-toggle')?.textContent ?? ''

async function axeClean(state: string) {
  const res = await axe.run(document, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] },
    rules: { 'color-contrast': { enabled: false } },
  })
  expect(res.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).slice(0, 3)}`), state).toEqual([])
}

describe('deep-link addresses', () => {
  it('reads and builds section, item and record, and rejects anything odd', () => {
    expect(parseHash('#messages/t1?for=evelyn')).toEqual({ route: 'messages', item: 't1', forRec: 'evelyn' })
    expect(parseHash('#results')).toEqual({ route: 'results', item: '', forRec: '' })
    expect(parseHash('#messages/<img src=x>?for=../x').item).toBe('')
    expect(parseHash('#messages/t1?for=a"b').forRec).toBe('')
    expect(link('billing', 'ebs1', 'evelyn')).toBe('#billing/ebs1?for=evelyn')
  })
})

describe('Home tiles', () => {
  it('each tile is one link with a visible action that its spoken name starts with', async () => {
    await mount()
    await signIn('single')
    expect(tiles().length).toBe(4)
    for (const a of tiles()) {
      const cta = a.querySelector('.tile-cta')!.textContent!
      expect(cta.length).toBeGreaterThan(3)
      expect(nameOf(a).startsWith(cta), nameOf(a)).toBe(true)
      expect(a.querySelectorAll('a,button,input,select,textarea,[tabindex]').length, 'nothing interactive inside a tile').toBe(0)
      for (const s of a.querySelectorAll('.tile-k,strong,.tile-d,.tile-cta')) expect(nameOf(a)).toContain(s.textContent)
    }
    expect(tileFor('Messages').querySelector('.tile-cta')!.textContent).toBe('Read message')
    expect(hashOf(tileFor('Messages'))).toBe('messages/t1')
    expect(tileFor('Next visit').querySelector('.tile-cta')!.textContent).toBe('View visit')
    // One person on the account: no patient photo needed on tiles.
    expect($().querySelector('.grid4 .tile-top .avatar')).toBeNull()
  })

  it('a message tile opens that conversation, marks it read and puts focus on it', async () => {
    await mount()
    await signIn('single')
    await go(hashOf(tileFor('Messages')))
    const head = $().querySelector<HTMLElement>('.reader [data-item="t1"]')!
    expect(head).toBeTruthy()
    expect(document.activeElement).toBe(head)
    expect($().querySelector('.thread-btn.on')?.textContent).toContain('Your October lab results')
    expect($().querySelector('.thread-btn.on.unread')).toBeNull()
    await axeClean('linked message')
  })

  it('links to a single result open its report and focus it; a missing item falls back to the page title', async () => {
    await mount()
    await signIn('caregiver')
    await go('results/ev-dr-cbc-tsh?for=evelyn')
    await until(() => current().includes('Evelyn'))
    const btn = $().querySelector<HTMLElement>('[data-item="ev-dr-cbc-tsh"]')!
    expect(btn.getAttribute('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(btn)
    await go('messages/nope')
    expect(document.activeElement?.id).toBe('page-title')
    expect($().querySelector('.reader .empty')).not.toBeNull()
  })

  it("shows the patient's photo on tiles for an account with more than one person", async () => {
    await mount()
    await signIn('caregiver')
    await go('home')
    const justMe = $().querySelector<HTMLInputElement>('input[name="family-mode"][value="me"]')!
    await (async () => { justMe.click(); await until(() => tiles().length > 0) })()
    expect(tiles().every(a => a.querySelector('.avatar'))).toBe(true)
    expect(nameOf(tileFor('Next visit'))).toContain('Marcus Bell')
  })
})

describe('family view rows', () => {
  it("each row links to that person's item, opens their record, and Back returns to the family view", async () => {
    await mount()
    await signIn('caregiver')
    const card = $().querySelector('.family-card[data-record="evelyn"]')!
    const row = [...card.querySelectorAll<HTMLAnchorElement>('a.fam-row')].find(a => a.querySelector('.fam-k')?.textContent === 'Messages')!
    expect(row.getAttribute('href')).toBe('#messages/et1?for=evelyn')
    expect(nameOf(row)).toMatch(/^Read message Evelyn Bell Messages 1 unread$/)
    expect(location.hash).toBe('#home?for=marcus')
    await go(hashOf(row))
    await until(() => current().includes('Evelyn'))
    expect(document.activeElement).toBe($().querySelector('[data-item="et1"]'))
    await go('home?for=marcus')
    await until(() => current().includes('Marcus'))
    expect($().querySelector('.family-card[data-record="evelyn"]')).not.toBeNull()
    await axeClean('family view with row links')
  })

  it("keeps a teen's private sections as plain text, with no link", async () => {
    await mount()
    await signIn('parent')
    const card = $().querySelector('.family-card[data-record="lucas"]')!
    const plain = [...card.querySelectorAll('li.fam-row')].map(li => li.querySelector('.fam-k')!.textContent)
    expect(plain).toEqual(['Messages', 'Results', 'Medications'])
    for (const a of card.querySelectorAll<HTMLAnchorElement>('a.fam-row')) expect(a.getAttribute('href')).toMatch(/for=lucas$/)
  })

  it("never opens a record the account can't see", async () => {
    await mount()
    await signIn('single')
    await go('messages/et1?for=evelyn')
    expect(current()).not.toContain('Evelyn')
    expect($().textContent).not.toContain('levothyroxine')
    expect(document.activeElement?.id).toBe('page-title')
  })
})

describe('choosing a record after following a ?for= link', () => {
  const switches = () => audit.list().filter(e => e.action === 'RECORD_SWITCHED').map(e => e.resource)
  const settle = () => act(async () => { await wait(50) })
  const familyRow = (record: string, label: string) =>
    [...$().querySelectorAll<HTMLAnchorElement>(`.family-card[data-record="${record}"] a.fam-row`)].find(a => a.querySelector('.fam-k')?.textContent === label)!

  it('keeps the choice, renames the address, logs one switch, and Back returns to the family view', async () => {
    await mount()
    await signIn('parent')
    audit.clear()
    expect(location.hash).toBe('#home?for=alicia')
    await click(familyRow('mateo', 'Next visit'))
    await until(() => current().includes('Mateo'))
    expect(location.hash).toMatch(/^#appointments\/.+\?for=mateo$/)

    await openRecord('sofia')
    await settle()
    expect(current()).toContain('Sofia')
    expect(location.hash).toMatch(/^#appointments(\/new)?\?for=sofia$/)
    expect(switches()).toEqual(['Patient/mateo', 'Patient/sofia'])

    await act(async () => { history.back(); await wait(50) })
    await until(() => current().includes('Alicia'))
    expect(location.hash).toBe('#home?for=alicia')
    expect($().querySelector('.family-card[data-record="mateo"]')).not.toBeNull()
  })

  it('opens the chosen record again after a reload', async () => {
    await mount()
    await signIn('parent')
    await go('appointments/new?for=mateo')
    await until(() => current().includes('Mateo'))
    await openRecord('sofia')
    await settle()
    const address = location.hash
    expect(address).toBe('#appointments/new?for=sofia')

    await mount()
    history.replaceState(null, '', address)
    await signIn('parent')
    await until(() => current().includes('Sofia'))
    expect(current()).toContain('Sofia')
    expect(location.hash).toBe(address)
  })

  it("drops the first person's item from the address", async () => {
    await mount()
    await signIn('caregiver')
    await go('messages/et1?for=evelyn')
    await until(() => current().includes('Evelyn'))
    await openRecord('marcus')
    await settle()
    expect(current()).toContain('Marcus')
    expect(location.hash).toBe('#messages?for=marcus')
  })

  it('also holds for the button on a family card, after coming Back to the family view', async () => {
    await mount()
    await signIn('parent')
    await go('home?for=mateo')
    await until(() => current().includes('Mateo'))
    await go('home?for=alicia')
    await until(() => current().includes('Alicia'))
    await click($().querySelector('.family-card[data-record="sofia"] button'))
    await settle()
    expect(current()).toContain('Sofia')
    expect(location.hash).toBe('#home?for=sofia')
  })
})

describe('Spanish action labels', () => {
  it('translates the action on tiles and rows', async () => {
    await mount()
    await signIn('caregiver')
    await chooseLanguage('es')
    const rows = [...$().querySelectorAll('.fam-cta')].map(e => e.textContent)
    expect(rows).toContain('Leer mensaje')
    expect(rows).toContain('Ver cita')
    await axeClean('family view in Spanish')
  })
})
