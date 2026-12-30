// @vitest-environment jsdom
/** Home lists only what's new or needs doing for each person, and each line leads to where it's done. */
import { describe, expect, it } from 'vitest'
import { $, byText, chooseLanguage, click, go, mount, openRecord, signIn, until } from './test-helpers'
import { records } from './data/households'
import { dataEs } from './i18n/data-es'

const kinds = (root: ParentNode = $()) => [...root.querySelectorAll('.todo-item')].map(a => a.getAttribute('data-todo'))
const bucket = (id: string) => $().querySelector<HTMLElement>(`.family-card[data-record="${id}"]`)!
const item = (kind: string, root: ParentNode = $()) => root.querySelector<HTMLAnchorElement>(`.todo-item[data-todo=${kind}]`)
const spoken = (el: Element) => (el.getAttribute('aria-labelledby') ?? '').split(' ').map(id => document.getElementById(id)?.textContent ?? '').join(' ')

describe('what needs attention', () => {
  it('lists each thing once, most pressing first, and the count leaves out the next visit', async () => {
    await mount()
    await signIn('single')
    expect(kinds()).toEqual(['result', 'message', 'checkin', 'renewal', 'followup', 'bill', 'reminder', 'reminder'])
    expect($().querySelector('main')!.textContent).toContain('8 to look at')
    for (const a of $().querySelectorAll('.todo-item')) {
      expect(spoken(a).startsWith(a.querySelector('.todo-cta')!.textContent!), spoken(a)).toBe(true)
      expect(a.querySelectorAll('a,button')).toHaveLength(0)
    }
  })

  it('drops each item once it has been handled', async () => {
    await mount()
    await signIn('single')
    await go('messages/t1')
    await go('medications')
    for (const b of [...$().querySelectorAll('.med button')]) await click(b)
    await go('results')
    for (const r of $().querySelectorAll('.panel-head[aria-expanded=false]')) await click(r)
    await go('home')
    expect(kinds()).not.toContain('message')
    expect(kinds()).not.toContain('renewal')
    expect(kinds()).not.toContain('result')
    expect(kinds()).toContain('bill')
    expect(byText('.tile', 'Results')!.textContent).toContain('No new results')
  })

  it('groups the family by person, and says so when someone has nothing new', async () => {
    await mount()
    await signIn('parent')
    expect(kinds(bucket('alicia'))).toEqual([])
    expect(bucket('alicia').textContent).toContain('Nothing new, and nothing to do right now.')
    expect(kinds(bucket('sofia'))).toContain('message')
    expect(kinds(bucket('lucas')).filter(k => ['result', 'message', 'renewal', 'followup'].includes(k!))).toEqual([])
    // Her last result is six months old, so it isn't called new.
    expect(item('result', bucket('sofia'))).toBeNull()
    // A zero balance is not something to do.
    expect(item('bill', bucket('sofia'))).toBeNull()
    expect(item('bill', bucket('mateo'))!.textContent).toContain('$30.00 due')
  })
})

describe('links in the top card', () => {
  it('links Your choices, and links a relative\'s news straight to it', async () => {
    await mount()
    await signIn('sharing')
    const a = byText('.hero-points a', 'Your choices') as HTMLAnchorElement
    expect(a.getAttribute('href')).toBe('#choices')
    await go('choices')
    expect($().querySelector('h1')!.textContent).toBe('Your choices')
    await mount()
    await signIn('caregiver')
    expect(byText('.hero-points a', 'new results')!.getAttribute('href')).toBe('#results/ev-dr-cbc-tsh?for=evelyn')
  })

  it('keeps the link words in both languages', () => {
    for (const r of Object.values(records)) for (const p of [...r.highlight.points, ...(r.own?.points ?? [])]) {
      if (!p.go) continue
      expect(p.text).toContain(p.go.words)
      expect(dataEs[p.text]).toContain(dataEs[p.go.words])
    }
  })
})

describe('message buttons', () => {
  it('say who the message goes to and who it is about, and open the form with that person chosen', async () => {
    await mount()
    await signIn('parent')
    const to = (id: string) => bucket(id).querySelector<HTMLAnchorElement>('[data-quick=message]')!
    expect(to('alicia').textContent).toBe('Message Dr. Amara Okafor')
    expect(to('sofia').textContent).toBe('Message Dr. Nina Shah about Sofia, Date of birth: Jun 3, 2017')
    expect(to('sofia-c').textContent).toBe('Message Dr. Nina Shah about Sofia, Date of birth: Feb 10, 2022')
    await go(to('sofia').getAttribute('href')!.slice(1))
    await until(() => !!$().querySelector('select[name=to]'))
    expect($().querySelector<HTMLSelectElement>('select[name=to]')!.value).toBe('shah')
    expect([...$().querySelectorAll('main button')].map(b => b.textContent)).toContain('Send message to Dr. Nina Shah')
  })

  it('never reads just "Send a message", in either language', async () => {
    await mount()
    await signIn('parent')
    await openRecord('mateo')
    await go('home')
    const bare = () => [...$().querySelectorAll('main a, main button')].map(a => a.textContent!.trim()).filter(x => /^(Send a message|Enviar un mensaje|Send a secure message|Enviar un mensaje seguro)$/.test(x))
    expect(bare()).toEqual([])
    await chooseLanguage('es')
    expect(byText('[data-quick=message]', 'Enviar un mensaje a')).toBeTruthy()
    expect(bare()).toEqual([])
  })
})

describe('the first screen and the numbered list', () => {
  it('says what the demo is, offers each person once, and comes back to the same one', async () => {
    await mount()
    expect($().querySelector('h1')!.textContent).toBe('Try a patient portal as one of six made-up people')
    expect($().querySelectorAll('.how li').length).toBe(3)
    const names = [...$().querySelectorAll('[data-persona]')].map(b => b.textContent)
    expect(names).toEqual(['Jordan Rivera', 'Marcus Bell', 'Evelyn Bell', 'Alicia Moreno', 'Daniel Moreno', 'Lucas Moreno'].map(n => `Continue as ${n}`))
    await click($().querySelector('[data-persona=parent]'))
    expect($().querySelector('.code-card')!.textContent).toContain('Signing in as Alicia Moreno')
    await click(byText('button', 'Pick someone else'))
    expect(document.activeElement!.getAttribute('data-persona')).toBe('parent')
  })
  it('numbers what needs doing, and leaves a booked visit out of the count', async () => {
    await mount(); await signIn('caregiver')
    const lists = [...$().querySelectorAll('ol.todo')]
    expect(lists.length).toBe(1)
    expect(kinds(lists[0])).not.toContain('visit'); expect(lists[0].children.length).toBe(7)
    expect(kinds($().querySelector('ul.todo.later')!)).toEqual(['visit'])
  })
})
