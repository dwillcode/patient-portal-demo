// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { $, chooseLanguage, click, go, mount, openRecord, signIn, until, wait } from './test-helpers'
import { audit } from './security/audit'

const names = (within = '') => [...$().querySelectorAll<HTMLAnchorElement>(`${within} a.name-link:not([data-provider])`)]
const hrefs = (within = '') => names(within).map(a => a.getAttribute('href'))
const banner = () => $().querySelector('.whose')?.textContent ?? ''
const switches = () => audit.list().filter(e => e.action === 'RECORD_SWITCHED').map(e => e.resource)
const settle = () => act(async () => { await wait(50); await audit.settled() })

describe('patient names link to their Home page', () => {
  beforeEach(async () => { await mount() })

  it('links the name in a hero bullet, opens that Home, and logs one switch', async () => {
    await signIn('caregiver')
    audit.clear()
    const [a, ...rest] = names('.hero')
    expect(rest).toEqual([])
    expect(a.textContent).toBe('Evelyn')
    expect(a.getAttribute('href')).toBe('#home?for=evelyn')
    expect(a.getAttribute('aria-label')).toBe('Evelyn Bell, Date of birth: May 21, 1948')
    expect($().querySelector('.hero')?.textContent).not.toContain('record menu')
    await click(a)
    await until(() => banner().includes('Evelyn'))
    await settle()
    expect(banner()).toContain("Evelyn Bell's record")
    expect(document.activeElement?.id).toBe('page-title')
    expect(switches()).toEqual(['Patient/evelyn'])
    expect(hrefs(), "on Evelyn's own Home, only the account holder's name links").toEqual(['#home?for=marcus', '#home?for=marcus'])
  })

  it('links every family card but your own, and keeps the two Sofias apart', async () => {
    await signIn('parent')
    expect(hrefs('.family-card h3')).toEqual(['sofia', 'mateo', 'lucas', 'sofia-c'].map(r => `#home?for=${r}`))
    const sofias = names('.family-card h3').filter(a => a.textContent === 'Sofia Moreno').map(a => a.getAttribute('aria-label'))
    expect(sofias).toEqual(['Sofia Moreno, Date of birth: Jun 3, 2017', 'Sofia Moreno, Date of birth: Feb 10, 2022'])
    await click(names('.family-card[data-record="sofia-c"]')[0])
    await until(() => banner().includes('2022'))
    expect(banner()).toContain('date of birth Feb 10, 2022')
  })

  it('links names in the banner and billing notes, and Back returns to the same person', async () => {
    await signIn('parent')
    await openRecord('sofia-c')
    await go('billing')
    expect(hrefs('.whose')).toEqual(['#home?for=sofia-c'])
    expect(hrefs('.note')).toEqual(['#home?for=sofia-c', '#home?for=alicia'])
    expect($().querySelector('.note')?.textContent).toBe('Bills for Sofia go to Alicia Moreno as the parent or guardian.')
    await click(names('.note')[1])
    await until(() => banner().includes('your own record'))
    expect(banner()).toContain('your own record')
    await act(async () => { history.back(); await wait(50) })
    await until(() => banner().includes('2022'))
    expect(banner()).toContain('2022')
    expect($().querySelector('h1')?.textContent).toBe('Billing')
  })

  it("lists the records you can open as links, and a teen's private sections stay private", async () => {
    await signIn('parent')
    await go('record')
    const lucas = names('main .list').find(a => a.textContent === 'Lucas Moreno')!
    expect(hrefs('main .list')).toHaveLength(4)
    await click(lucas)
    await until(() => banner().includes('Lucas'))
    expect(banner()).toContain('Limited access')
    await go('messages')
    expect($().textContent).toContain("This part of Lucas's record is private")
  })

  it('works in Spanish', async () => {
    await signIn('parent')
    await chooseLanguage('es')
    expect(names('.hero').map(a => a.textContent)).toEqual(['Sofia'])
    await openRecord('sofia-c')
    await go('billing')
    expect(hrefs('.note')).toEqual(['#home?for=sofia-c', '#home?for=alicia'])
    expect(hrefs('.whose')).toEqual(['#home?for=sofia-c'])
  })
})
