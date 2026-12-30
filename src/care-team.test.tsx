// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { $, byText, chooseLanguage, click, go, mount, openRecord, signIn } from './test-helpers'
import { personaById } from './data/households'
import { openSlots, providers } from './data/patient'
import { providerPhotos, providerSprite, cropOf } from './data/photos'
import { mapLinks, placeFor, places } from './data/places'
import { routes } from './App'

const cards = () => [...$().querySelectorAll('.provider h2')].map(h => h.textContent)
const DOCTOR = /\bDra?\. (?:Amara |Lena |Nina )?(?:Okafor|Park|Shah)\b/
/** Links can't sit inside controls; message text is shown exactly as written. */
const PLAIN = 'a, button, select, textarea, .bubble p, .sr, .toasts'

describe('provider names and photos', () => {
  it('has a photo or an icon for every provider, each photo inside its own cell', () => {
    for (const p of providers) expect(!!providerPhotos[p.id], p.id).toBe(!p.icon)
    const cellW = (providerSprite.width - 2 * providerSprite.gutter) / 3
    for (const p of Object.values(providerPhotos)) {
      const c = cropOf(p, providerSprite), left = p.cell * (cellW + providerSprite.gutter)
      expect(c.x).toBeGreaterThanOrEqual(left)
      expect(c.x + c.stripWidth).toBeLessThanOrEqual(left + cellW)
      expect(c.y).toBeGreaterThanOrEqual(0)
    }
  })

  for (const persona of ['single', 'caregiver', 'parent'] as const) for (const lang of ['en', 'es'] as const) {
    it(`links every provider name on every page to a card that exists: ${persona}, ${lang}`, async () => {
      await mount()
      await signIn(persona)
      if (lang === 'es') await chooseLanguage('es')
      const missed = new Set<string>()
      for (const a of personaById(persona).access) {
        if (persona !== 'single') await openRecord(a.recordId)
        await go('care-team')
        const team = [...$().querySelectorAll('.provider h2')].map(h => h.getAttribute('data-item'))
        for (const r of [...routes.map(r => r.id).filter(r => r !== 'care-team'), 'appointments/new', 'appointments/prep-a1', 'appointments/prep-eb1']) {
          await go(r)
          for (const b of $().querySelectorAll('.panel-head[aria-expanded="false"]')) await click(b)
          if (r === 'messages') await click($().querySelector('.thread-btn') ?? $().querySelector('h1'))
          const w = document.createTreeWalker($(), NodeFilter.SHOW_TEXT)
          while (w.nextNode()) if (DOCTOR.test(w.currentNode.textContent!) && !w.currentNode.parentElement!.closest(PLAIN)) missed.add(`${a.recordId} ${r}: ${w.currentNode.textContent}`)
          for (const l of $().querySelectorAll('a[data-provider]')) {
            expect(l.parentElement!.closest('a, button')).toBeNull()
            if (!l.getAttribute('href')!.includes('for=')) expect(team, `${a.recordId} ${r}`).toContain(l.getAttribute('data-provider'))
          }
        }
      }
      expect([...missed]).toEqual([])
    }, 30_000)
  }

  it('shows the photo beside the name on visits, messages, results, medicines and the health summary', async () => {
    await mount()
    await signIn('single')
    const near = (sel: string) => $().querySelector(`${sel} .avatar[data-cell="${providerPhotos.okafor.cell}"]`)
    expect(near('.grid4 .tile')).not.toBeNull()
    await go('appointments')
    expect(near('.appt')).not.toBeNull()
    expect($().querySelector('.appt .avatar-face')!.getAttribute('style')).toContain('faces/providers.jpg')
    await go('messages')
    await click($().querySelector('.thread-btn'))
    expect(near('.thread-btn')).not.toBeNull()
    expect(near('.bubble')).not.toBeNull()
    await go('results')
    for (const b of $().querySelectorAll('.panel-head[aria-expanded="false"]')) await click(b)
    expect(near('.note')).not.toBeNull()
    await go('medications')
    expect(near('.med')).not.toBeNull()
    await go('record')
    expect(near('dd')).not.toBeNull()
  })
})

describe('Care Team page', () => {
  it("shows the open record's own team", async () => {
    await mount()
    await signIn('single')
    await go('care-team')
    expect(cards()).toEqual(['Dr. Amara Okafor', 'Dr. Lena Park', 'Nurse triage team', 'Billing office'])
    expect($().querySelector('.card')!.textContent).toContain('call or text 911')
    await signInParent()
    await openRecord('sofia')
    await go('care-team')
    expect(cards()).toEqual(['Dr. Nina Shah', 'Nurse triage team', 'Billing office'])
  })
  const signInParent = async () => { await mount(); await signIn('parent') }

  it('moves to a provider, and starts a message or booking with them', async () => {
    await mount()
    await signIn('single')
    await go('care-team/park')
    expect(document.activeElement?.textContent).toBe('Dr. Lena Park')
    const card = document.activeElement!.closest('.card')!
    const [msg, book] = [...card.querySelectorAll('.row a')].map(a => a.getAttribute('href')!.slice(1))
    await go(msg)
    expect($().querySelector<HTMLSelectElement>('form.card select[name=to]')!.value).toBe('park')
    expect(document.activeElement?.getAttribute('name')).toBe('topic')
    await go(book)
    expect($().querySelector<HTMLSelectElement>('form.card select')!.value).toBe('park')
    expect(document.activeElement).toBe($().querySelector('form.form select'))
  })

  it('offers a call instead of a message on a limited record', async () => {
    await signInParent()
    await openRecord('lucas')
    await go('care-team')
    expect(cards()).toContain('Dr. Nina Shah')
    expect($().querySelector('main a[href^="#messages/new"]')).toBeNull()
    expect(byText('.provider a', 'Call (555) 010-4400')?.getAttribute('href')).toBe('tel:5550104400')
  })
})

describe('maps', () => {
  it('has a place for every provider who can be booked, and every in-person visit', () => {
    for (const id of Object.keys(openSlots)) expect(placeFor(providers.find(p => p.id === id)!.place), id).toBeTruthy()
  })

  it("puts only the clinic's address in map links", () => {
    for (const p of places) for (const m of mapLinks(p)) {
      const u = new URL(m.href)
      expect(u.protocol).toBe('https:')
      expect([...u.searchParams.values()].filter(v => !['1', 'yes'].includes(v))).toEqual([`${p.street}, ${p.city}`])
    }
  })

  it('shows a map and links on in-person visits only', async () => {
    await mount()
    await signIn('single')
    await go('appointments')
    const [inPerson, video] = $().querySelectorAll('.appt')
    expect(inPerson.querySelector('svg.map')!.getAttribute('aria-label')).toContain('Oakridge Family Medicine')
    const links = [...inPerson.querySelectorAll('.map-links a')]
    expect(links.map(a => a.firstChild!.textContent)).toEqual(['Apple Maps', 'Google Maps', 'Waze'])
    for (const a of links) expect(a.getAttribute('rel')).toBe('noopener noreferrer')
    expect(video.textContent).toContain('Video visit')
    expect(video.querySelector('.place')).toBeNull()
  })

  it("sends an in-person visit to that provider's own building", async () => {
    await mount()
    await signIn('single')
    await go('appointments/new-park')
    await click($().querySelector('.slot input'))
    await click(byText('button', 'Book visit'))
    expect([...$().querySelectorAll('.appt address')].map(a => a.textContent).join()).toContain('Oakridge Specialty Center')
  })
})
