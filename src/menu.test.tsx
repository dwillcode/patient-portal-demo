// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { $, chooseLanguage, click, go, mount, openRecord, setValue, signIn } from './test-helpers'
import { routes } from './App'
import { setSharing } from './choices'
import { GROUPS, TASKS } from './menu'

const box = () => $().querySelector<HTMLInputElement>('.nav-search input')!
const find = async (q: string) => { await setValue(box(), q); return [...$().querySelectorAll('.nav-found a')].map(a => a.getAttribute('href')) }

describe('the menu', () => {
  it('puts every page in one named group, with Home on its own', async () => {
    expect(['home', ...Object.values(GROUPS).flat()].sort()).toEqual(routes.map(r => r.id).sort())
    await mount()
    await signIn('single')
    const lists = [...$().querySelectorAll('.nav-group ul')].map(u => document.getElementById(u.getAttribute('aria-labelledby')!)!.textContent)
    expect(lists).toEqual(['Care', 'Health record', 'Account', 'Help'])
    expect($().querySelectorAll('.nav .nav-item[aria-current=page]')).toHaveLength(1)
  })

  it('finds pages and tasks by everyday words', async () => {
    await mount()
    await signIn('single')
    expect(await find('labs')).toEqual(['#results', '#choices/results'])
    expect(await find('pay bill')).toContain('#billing/pay')
    expect(await find('REFILL')).toContain('#medications')
    expect(await find('spanish')).toEqual(['#settings'])
    expect($().querySelector('.nav-count')!.textContent).toBe('1 match')
    expect(await find('zzz')).toEqual([])
    expect($().querySelector('.nav-count')!.textContent).toMatch(/No matches.*call \(555\) 010-4400.*911/)
    await act(async () => { box().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
    expect(box().value).toBe('')
    expect($().querySelectorAll('.nav-group')).toHaveLength(4)
  })

  it('moves to the first match on Enter, opens every task it lists, and clears', async () => {
    await mount()
    await signIn('sharing')
    await setValue(box(), 'pharmacy')
    await act(async () => { box().form!.requestSubmit() })
    expect(document.activeElement!.closest('.nav-found')).not.toBeNull()
    await click($().querySelector('.nav-found a[href="#choices/pharmacy"]'))
    expect(box().value).toBe('')
    for (const k of TASKS) {
      await go(`${k.page}/${k.item}`)
      expect(location.hash, k.id).toBe(`#${k.page}/${k.item}`)
      expect($().querySelector('main h1'), k.id).not.toBeNull()
    }
  })

  it('never offers a page or task this account can\'t open', async () => {
    await mount()
    setSharing('evelyn', 'usr-marcus', { hidden: ['medications', 'billing', 'record'] })
    await signIn('caregiver')
    await openRecord('evelyn')
    for (const q of ['refill', 'pay', 'bill', 'pharmacy', 'download', 'estimate']) for (const h of await find(q)) expect(h, q).not.toMatch(/medications|billing\b(?!$)|#billing|record|pharmacy/)
    expect(await find('who can see')).toEqual([])
  })

  it('works in Spanish without accents, and from the collapsed sidebar', async () => {
    await mount()
    await signIn('single')
    await chooseLanguage('es')
    expect(await find('facturacion')).toContain('#billing')
    expect(await find('farmacia')).toContain('#choices/pharmacy')
    await click($().querySelector('.nav-toggle'))
    expect(box().value).toBe('')
    await click($().querySelector('.nav-find'))
    expect($().querySelector('.shell')!.classList.contains('nav-collapsed')).toBe(false)
    expect(document.activeElement).toBe(box())
  })
})
