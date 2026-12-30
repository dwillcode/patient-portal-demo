// @vitest-environment jsdom
/** What each setting does in the patient portal. */
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { $, byText, chooseLanguage, click, go, mount, openRecord, signIn, until } from '../test-helpers'
import { routes } from '../App'
import { DEFAULT_CONFIG, today } from './schema'
import { PUBLISHED_KEY } from './live'

const make = (fn: (c: any) => void) => { const c = structuredClone(DEFAULT_CONFIG) as any; fn(c); return c }
const store = (c: unknown) => localStorage.setItem(PUBLISHED_KEY, JSON.stringify(c))
/** Publishing in another tab: the storage changes, then this tab hears about it. */
const publish = (c: unknown) => act(async () => { store(c); window.dispatchEvent(new StorageEvent('storage', { key: PUBLISHED_KEY })) })
async function open(who: 'single' | 'caregiver' | 'parent', fn: (c: any) => void) {
  sessionStorage.clear(); localStorage.clear()
  store(make(fn))
  await mount({ keepStorage: true })
  await signIn(who)
}
const allOff = (c: any) => { for (const k in c.features) c.features[k] = false }
const everyScreen = async (fn: (at: string) => void, recs: string[]) => {
  for (const rec of recs) {
    if (rec) await openRecord(rec)
    for (const r of [...routes.map(r => r.id as string), 'appointments/new', 'appointments/prep-a1', 'appointments/prep-eb1', 'messages/new']) { await go(r); fn(`${rec || 'own'} ${r}`) }
  }
}

describe('settings in the portal', () => {
  it('shows the practice name, numbers, hours and colours everywhere, in both languages', async () => {
    await open('single', c => { Object.assign(c.practice, { name: 'Maple Street Clinic', phone: '(555) 010-7000', text: '(555) 010-7001', palette: 'plum' }); c.practice.hours.fri = null })
    expect(document.documentElement.dataset.palette).toBe('plum')
    const gone = (at: string) => {
      const s = $().textContent!
      expect(s, at).toContain('Maple Street Clinic')
      expect(s, at).not.toMatch(/010-440[01]/)
      expect($().innerHTML, at).not.toMatch(/555010440[01]/)
    }
    await everyScreen(gone, [''])
    await go('billing')
    expect($().textContent).toContain('statements from Maple Street Clinic')
    await go('care-team')
    expect($().textContent).toContain('Phones are answered Monday to Thursday 8 AM to 6 PM.')
    await chooseLanguage('es')
    expect($().textContent).toContain('Se contestan llamadas de lunes a jueves de 8 a. m. a 6 p. m. Los mensajes')
    await everyScreen(gone, [''])
  }, 30_000)

  it.each([['single', ['']], ['caregiver', ['marcus', 'evelyn']], ['parent', ['alicia', 'sofia', 'mateo', 'lucas', 'sofia-c']]] as const)('with every feature off, leaves no way in, and safety stays: %s', async (who, recs) => {
    await open(who, allOff)
    const first = who === 'single' ? recs : recs.slice(1).concat(recs[0])
    await everyScreen(at => {
      const html = $().innerHTML
      expect(html, at).not.toMatch(/href="#billing|href="#appointments\/(new|prep)/)
      expect($().querySelector('.lang-pick'), at).toBeNull()
      expect($().querySelector('.prep'), at).toBeNull()
      expect([...$().querySelectorAll('button')].map(b => b.textContent), at).not.toContain('Book a visit')
      expect($().textContent, at).not.toMatch(/You can book it now|book a follow-up from there/)
    }, [...first])
    await go('home')
    expect($().querySelector('.main-col')!.textContent).not.toContain('Balance')
    await go('care-team')
    expect($().textContent).toContain('In an emergency, call or text 911.')
    expect($().querySelector('a[href="tel:5550104400"]')).not.toBeNull()
    expect($().querySelector('.nav a[href="#messages"]')).not.toBeNull()
    await go('appointments')
    expect(byText('.no-booking a', 'Call (555) 010-4400')).toBeTruthy()
  }, 30_000)

  it('opens Home with a message for an old link to something turned off', async () => {
    await open('single', allOff)
    await go('billing')
    expect(location.hash).toBe('#home')
    expect($().querySelector('.hero')).not.toBeNull()
    expect($().querySelector('.toasts')!.textContent).toContain("That page isn't available right now. For help, call (555) 010-4400.")
  })

  it('updates an open portal, but leaves an open page alone until the patient leaves it', async () => {
    await open('single', () => {})
    await go('appointments/prep-a1')
    await publish(make(c => { allOff(c); c.practice.name = 'New Name Clinic' }))
    expect($().querySelector('.brand')!.textContent).toContain('New Name Clinic')
    expect($().querySelector('.nav a[href="#billing"]')).toBeNull()
    expect($().querySelector('.prep')).not.toBeNull()
    await go('messages'); await go('appointments/prep-a1')
    expect(location.hash).toBe('#home')
    expect($().querySelector('.prep')).toBeNull()
  })

  it('lets someone finish in Spanish after Spanish is turned off, then starts in English', async () => {
    await open('single', () => {})
    await chooseLanguage('es')
    await publish(make(allOff))
    expect(document.documentElement.lang).toBe('es')
    await click($().querySelector('.bar-session .btn.ghost')); await until(() => !!$().querySelector('.signin'))
    expect(document.documentElement.lang).toBe('en')
    expect(byText('h1', 'Try a patient portal')).toBeTruthy()
  })

  it('shows a notice as plain text, in the reader\'s language, before and after sign-in', async () => {
    const notice = { on: true, en: '<img src=x onerror=alert(1)> Closed Friday', es: 'Cerrado el viernes', from: today(), to: today() }
    await mount(); store(make(c => { c.notice = notice })); await mount({ keepStorage: true })
    expect($().querySelector('.site-notice')!.textContent).toContain('<img src=x onerror=alert(1)> Closed Friday')
    expect($().querySelector('.site-notice img')).toBeNull()
    await signIn('single')
    expect($().querySelector('.site-notice')!.textContent).toContain('Closed Friday')
    await chooseLanguage('es')
    expect($().querySelector('.site-notice')!.textContent).toContain('Cerrado el viernes')
    await publish(make(c => { c.notice = { ...notice, from: '2020-01-01', to: '2020-01-02' } }))
    expect($().querySelector('.site-notice')).toBeNull()
  })
})
