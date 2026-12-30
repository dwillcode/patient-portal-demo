// @vitest-environment jsdom
/** "Try it yourself" links: the right person is picked, the visitor signs in, and the steps stay until they're closed. */
import { afterEach, describe, expect, it } from 'vitest'
import axe from 'axe-core'
import { act } from 'react'
import { $, byText, chooseLanguage, click, mount, setValue, signIn, until } from './test-helpers'
import { parseHash } from './nav'
import { personaById } from './data/households'
import { openTryForTests, TRIES, type TryId } from './tries'

const open = async (id: string | null) => { await mount(); await act(async () => { openTryForTests(id) }); await remount() }
/** The person is picked when the sign-in page opens, so open it again with the link in place. */
const remount = async () => { await mount() }
const clean = async () => expect((await axe.run(document, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html.slice(0, 80)}`)).toEqual([])
const verify = async () => {
  await setValue($().querySelector<HTMLInputElement>('#otp')!, $().querySelector('.code-demo strong')!.textContent!)
  await act(async () => { $().querySelector('form')!.requestSubmit() })
  await until(() => !!$().querySelector('.shell'))
}
afterEach(() => act(async () => { openTryForTests(null) }))

describe('Try it yourself', () => {
  it.each(Object.keys(TRIES) as TryId[])('%s: picks the person, waits for them to sign in, and opens the right page', async id => {
    await open(id)
    expect($().querySelector('.shell')).toBeNull()
    expect(document.activeElement!.id).toBe('otp')
    expect($().textContent).toContain(personaById(TRIES[id].persona).user.name)
    expect($().querySelectorAll('.try-card li')).toHaveLength(TRIES[id].steps.en.length + 1)
    await clean()
    await act(async () => { location.hash = TRIES[id].hash })
    await verify()
    const { route, forRec } = parseHash(TRIES[id].hash)
    await until(() => !!$().querySelector('.try-card') && !!$().querySelector('main h1'))
    expect(parseHash().route).toBe(route)
    if (forRec) expect($().querySelector('.sw-toggle')!.textContent).toMatch(new RegExp(forRec, 'i'))
    await clean()
  })
  it('keeps the steps after signing out, but lets the visitor pick the next person', async () => {
    await open('family')
    await verify()
    await click(byText('button', 'Sign out'))
    await until(() => !!$().querySelector('.person-card'))
    expect($().querySelector('.try-card')).not.toBeNull()
    await signIn('coparent')
    expect($().querySelector('.try-card')!.textContent).toContain('Two parents, one child')
  })
  it('closes for good and moves focus to the page title, and speaks Spanish', async () => {
    await open('result')
    await verify()
    await chooseLanguage('es')
    expect($().querySelector('.try-card')!.textContent).toContain('Pruébelo: Lea un resultado')
    const steps = $().querySelector('#try-steps')!
    await click(byText('button', 'Hacer pequeña')); expect(steps.hasAttribute('hidden')).toBe(true)
    await click(byText('button', 'Cerrar pasos'))
    expect($().querySelector('.try-card')).toBeNull()
    expect(document.activeElement!.id).toBe('page-title')
  })
  it('shows nothing without a link, or with one that isn’t known', async () => {
    for (const id of [null, 'nope', 'constructor']) { await open(id); expect($().querySelector('.try-card, #otp')).toBeNull() }
  })
})
