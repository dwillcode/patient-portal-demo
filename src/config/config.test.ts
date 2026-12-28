// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { getConfig, PUBLISHED_KEY, DRAFT_KEY } from './live'
import { hoursText } from './hours'
import { check, DEFAULT_CONFIG as D, noticeShows, parseConfig, tidyPhone, type PortalConfig } from './schema'

const make = (fn: (c: any) => void) => { const c = structuredClone(D) as any; fn(c); return c }
beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '/') })

describe('settings rules', () => {
  it('accepts the defaults', () => { expect(check(D)).toEqual([]); expect(parseConfig(D)).toEqual(D) })
  it.each<[string, (c: any) => void]>([
    ['unknown version', c => { c.schema = 2 }], ['missing part', c => { delete c.features }], ['wrong type', c => { c.features.billing = 'no' }],
    ['array', c => { c.practice = [] }], ['no phone', c => { c.practice.phone = '' }], ['short phone', c => { c.practice.phone = '911' }],
    ['script in phone', c => { c.practice.phone = 'javascript:alert(1)' }], ['blank name', c => { c.practice.name = '   ' }], ['made-up colours', c => { c.practice.palette = 'red;}body{display:none' }],
    ['closing before opening', c => { c.practice.hours.mon = { open: '18:00', close: '08:00' } }], ['bad time', c => { c.practice.hours.mon = { open: '8', close: '25:00' } }],
    ['never open', c => { for (const d in c.practice.hours) c.practice.hours[d] = null }],
    ['notice without Spanish', c => { c.notice = { on: true, en: 'Closed Friday', es: '', from: '2027-01-01', to: '2027-01-01' } }],
    ['notice with a date that does not exist', c => { c.notice = { on: true, en: 'Closed', es: 'Cerrado', from: '2027-02-30', to: '2027-03-01' } }],
    ['notice that ends before it starts', c => { c.notice = { on: true, en: 'Closed', es: 'Cerrado', from: '2027-01-02', to: '2027-01-01' } }],
  ])('refuses: %s, and the portal uses the defaults', (_, fn) => {
    const bad = make(fn)
    expect(parseConfig(bad)).toBeNull()
    localStorage.setItem(PUBLISHED_KEY, JSON.stringify(bad))
    expect(getConfig()).toEqual(D)
  })
  it.each(['{', 'null', '[]', '""', '{"__proto__":{"schema":1}}'])('survives damaged storage: %s', raw => { localStorage.setItem(PUBLISHED_KEY, raw); expect(getConfig()).toEqual(D) })
  it('drops unknown fields and hidden characters', () => {
    const c = parseConfig(make(c => { c.extra = 1; c.practice.name = 'Oak\u202E Family\u0000  Care'; c.practice.phone = '555.010.7777' }))!
    expect(c).not.toHaveProperty('extra')
    expect(c.practice.name).toBe('Oak Family Care')
    expect(c.practice.phone).toBe('(555) 010-7777')
  })
  it('needs no Spanish notice while Spanish is off', () => {
    expect(parseConfig(make(c => { c.features.spanish = false; c.notice = { on: true, en: 'Closed', es: '', from: '2027-01-01', to: '2027-01-02' } }))).not.toBeNull()
  })
  it('keeps the draft out of the live portal', () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ config: make(c => { c.practice.name = 'Draft Name' }) }))
    expect(getConfig().practice.name).toBe(D.practice.name)
    history.replaceState(null, '', '/?preview=1')
    expect(getConfig().practice.name).toBe('Draft Name')
  })
})

it('tidies phone numbers', () => { expect(tidyPhone('555 010 4400')).toBe('(555) 010-4400'); expect(tidyPhone('1234')).toBe('1234') })
it('shows a notice from its first day through its last', () => {
  const n: PortalConfig['notice'] = { on: true, en: 'x', es: 'x', from: '2027-01-02', to: '2027-01-03' }
  expect(['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map(d => noticeShows(n, d))).toEqual([false, true, true, false])
  expect(noticeShows({ ...n, on: false }, '2027-01-02')).toBe(false)
})
it('writes hours in plain words in both languages', () => {
  const h = structuredClone(D.practice.hours)
  expect(hoursText(h, 'en')).toBe('weekdays 8 AM to 6 PM')
  expect(hoursText(h, 'es')).toBe('de lunes a viernes de 8 a. m. a 6 p. m.')
  h.fri = { open: '08:30', close: '12:00' }; h.wed = null; h.sat = { open: '09:00', close: '13:00' }
  expect(hoursText(h, 'en')).toBe('Monday to Tuesday 8 AM to 6 PM, Thursday 8 AM to 6 PM, Friday 8:30 AM to 12 PM, Saturday 9 AM to 1 PM')
  expect(hoursText(h, 'es')).toContain('los sábados de 9 a. m. a 1 p. m.')
})
