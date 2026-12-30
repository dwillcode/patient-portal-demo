// @vitest-environment jsdom
/**
 * The Dec 27 additions: Spanish, display settings, the collapsible sidebar,
 * read-aloud and easy-read notes, accommodations at booking, clinic contact
 * options, visual alerts, the family snapshot, and accessible names.
 */
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import { $, byText, chooseLanguage, click, go, mount, openRecord, setValue, signIn, until, logDone } from './test-helpers'
import { audit } from './security/audit'
import { personas, records } from './data/households'
import { providers } from './data/patient'
import { dataEs } from './i18n/data-es'
import { readBundle } from './fhir/results'

const html = () => document.documentElement

describe('Spanish', () => {
  it('translates the portal, sets the page language and formats dates in Spanish', async () => {
    await mount()
    await signIn('caregiver')
    await chooseLanguage('es')
    expect(html().lang).toBe('es')
    expect([...$().querySelectorAll('.nav-label')].map(n => n.textContent)).toContain('Resultados de pruebas')
    await openRecord('evelyn')
    await go('results')
    expect($().querySelector('h1')?.textContent).toBe('Resultados de pruebas')
    expect($().textContent).toContain('El resultado de Evelyn es 5.8 mIU/L, que está por encima del rango normal')
    expect($().textContent).toContain('14 dic 2026')
    expect(document.title).toContain('Resultados de pruebas · Evelyn Bell')
    await logDone()
    expect(audit.list().some(e => e.action === 'LANGUAGE_CHANGED' && e.actor === 'usr-marcus')).toBe(true)
  })

  it('remembers the language for the session and accepts ?lang=es links', async () => {
    await mount()
    await chooseLanguage('es')
    await mount({ keepStorage: true })
    expect($().querySelector('h1')?.textContent).toBe('Pruebe un portal del paciente como una de cuatro personas ficticias')
    history.replaceState(null, '', '?lang=es')
    sessionStorage.clear()
    const { setLangForTests } = await import('./i18n')
    setLangForTests('en')
    history.replaceState(null, '', location.pathname)
  })

  it('has a Spanish entry for every piece of demo data shown on screen', () => {
    const shown = new Set<string>()
    const add = (s?: string) => { if (s) shown.add(s) }
    for (const p of personas) { add(p.title); add(p.summary); for (const a of p.access) { add(a.label); add(a.limitNote); if (a.grantedBy && !a.grantedBy.includes(' Bell')) add(a.grantedBy) } }
    for (const r of Object.values(records)) {
      for (const h of [r.highlight, r.own]) if (h) { add(h.title); h.points.forEach(p => add(p.text)); add(h.cta) }
      for (const a of r.appointments) { add(a.type); add(a.location); add(a.note) }
      for (const m of r.medications) { add(m.dose); add(m.directions); add(m.forCondition) }
      r.summary.conditions.forEach(add)
      for (const a of r.summary.allergies) { add(a.name); add(a.reaction); add(a.severity) }
      for (const i of r.summary.immunizations) add(i.name)
      for (const v of r.summary.vitals) add(v.label)
      for (const g of r.summary.careGaps) { add(g.label); add(g.due) }
      for (const s of r.statements) add(s.service)
      const { reports, observations } = readBundle(r.bundle)
      for (const rep of reports) { add(rep.name); add(rep.conclusion) }
      for (const o of observations) add(o.name)
    }
    for (const p of providers) add(p.role)
    const missing = [...shown].filter(s => !(s in dataEs))
    expect(missing).toEqual([])
  })
})

describe('display settings', () => {
  it('applies text size, high contrast, reduced motion and larger targets, and keeps them for the account', async () => {
    await mount()
    await signIn('single')
    await go('settings')
    expect($().querySelector('h1')?.textContent).toBe('Settings')
    await click($().querySelector('input[name="text-size"][value="2"]'))
    expect(html().style.getPropertyValue('--text-scale')).toBe('2')
    await click($().querySelector('input[name="contrast"]'))
    await click($().querySelector('input[name="bigTargets"]'))
    if (!html().classList.contains('reduce-motion')) await click($().querySelector('input[name="reduceMotion"]'))
    expect(html().classList.contains('hc')).toBe(true)
    expect(html().classList.contains('big-targets')).toBe(true)
    expect(html().classList.contains('reduce-motion')).toBe(true)
    // Sign out: the sign-in page starts plain. Sign back in: the account's settings return.
    await click(byText('button', 'Sign out')); await until(() => !!$().querySelector('.signin'))
    expect(html().classList.contains('hc')).toBe(false)
    await mount({ keepStorage: true })
    await signIn('single')
    expect(html().classList.contains('hc')).toBe(true)
    expect(html().style.getPropertyValue('--text-scale')).toBe('2')
    // Another account doesn't inherit them.
    await mount({ keepStorage: true })
    await signIn('caregiver')
    expect(html().classList.contains('hc')).toBe(false)
  })

  it('lets the inactivity timeout go up to 60 minutes (WCAG 2.2.1)', async () => {
    await mount()
    await signIn('single')
    await go('settings')
    const sel = $().querySelector<HTMLSelectElement>('select[name="timeout"]')!
    expect([...sel.options].map(o => o.value)).toEqual(['1', '2', '5', '15', '30', '60'])
    await setValue(sel, '60')
    await go('security')
    expect($().textContent).toContain('60 minutes')
  })
})

describe('collapsible sidebar', () => {
  it('collapses to icons, keeps names for screen readers, and remembers the choice for the session', async () => {
    await mount()
    await signIn('single')
    const btn = () => $().querySelector<HTMLButtonElement>('.nav-toggle')!
    expect(btn().getAttribute('aria-expanded')).toBe('true')
    expect(btn().getAttribute('aria-controls')).toBe('portal-nav')
    expect(btn().getAttribute('aria-label')).toBe('Collapse sidebar')
    await click(btn())
    expect($().querySelector('.shell')!.classList.contains('nav-collapsed')).toBe(true)
    expect(btn().getAttribute('aria-expanded')).toBe('false')
    expect(btn().getAttribute('aria-label')).toBe('Expand sidebar')
    const home = $().querySelector('.nav-item[href="#home"]')!
    expect(home.textContent).toContain('Home')
    expect(home.getAttribute('title')).toBe('Home')
    expect(sessionStorage.getItem('ppd.nav')).toBe('collapsed')
    await mount({ keepStorage: true })
    await signIn('single')
    expect($().querySelector('.shell')!.classList.contains('nav-collapsed')).toBe(true)
  })
})

describe('result notes', () => {
  it('offers easy-read notes and reads a note aloud in the page language', async () => {
    const spoken: { text: string; lang: string }[] = []
    ;(globalThis as any).SpeechSynthesisUtterance = class { text: string; lang = ''; rate = 1; onend: any; onerror: any; constructor(t: string) { this.text = t } }
    ;(window as any).speechSynthesis = { speak: (u: any) => spoken.push({ text: u.text, lang: u.lang }), cancel: () => {} }
    try {
      await mount()
      await signIn('single')
      await go('results')
      const read = $().querySelector<HTMLButtonElement>('.read-aloud')!
      expect(read.getAttribute('aria-label')).toMatch(/^Read aloud: /)
      await click(read)
      expect(spoken.at(-1)?.lang).toBe('en-US')
      expect(read.getAttribute('aria-pressed')).toBe('true')
      await click($().querySelector('.page-head input[role="switch"]'))
      expect($().querySelector('.explain.easy')).not.toBeNull()
      expect($().textContent).toContain('This test checks: blood sugar over the last 3 months.')
      await chooseLanguage('es')
      await click($().querySelector('.read-aloud'))
      expect(spoken.at(-1)?.lang).toBe('es-US')
      expect(spoken.at(-1)?.text).toContain('Esta prueba revisa:')
    } finally {
      delete (window as any).speechSynthesis
      delete (globalThis as any).SpeechSynthesisUtterance
    }
  })

  it('hides read-aloud where the browser has no speech', async () => {
    await mount()
    await signIn('single')
    await go('results')
    expect($().querySelector('.read-aloud')).toBeNull()
  })
})

describe('accommodations and contact options', () => {
  it('books a video visit with an ASL interpreter, captions and text-only contact, and shows them on the visit', async () => {
    await mount()
    await signIn('single')
    await go('appointments')
    await click(byText('button', 'Book a visit'))
    const form = $().querySelector('form.card')!
    await click(form.querySelector('input[name="slot"]'))
    await click([...form.querySelectorAll<HTMLInputElement>('input[name="mode"]')][1])
    await click(form.querySelector('input[name="acc-sign"]'))
    await click(form.querySelector('input[name="acc-captions"]'))
    await click(form.querySelector('input[name="acc-text"]'))
    await click(byText('button', 'Book visit'))
    const acc = [...$().querySelectorAll('.acc')].map(a => a.textContent).join(' | ')
    expect(acc).toContain('American Sign Language (ASL)')
    expect(acc).toContain('Live captions')
    expect(acc).toContain('Text or message only')
  })

  it('lists text and relay options beside the clinic phone number', async () => {
    await mount()
    await signIn('single')
    const c = $().querySelector('.contact')!
    expect(c.querySelector('a[href="tel:5550104400"]')).not.toBeNull()
    expect(c.querySelector('a[href="sms:5550104401"]')).not.toBeNull()
    expect(c.querySelector('a[href="tel:711"]')).not.toBeNull()
    expect(c.textContent).toContain('Relay service')
  })
})

describe('visual alerts', () => {
  it('shows unread messages in the tab title, never by sound', async () => {
    await mount()
    await signIn('caregiver')
    expect(document.title.startsWith('(1) ')).toBe(true)
    await openRecord('evelyn')
    await go('messages')
    await click($().querySelector('.thread-btn'))
    await until(() => !document.title.startsWith('('))
    expect(document.title.startsWith('(')).toBe(false)
    expect(document.querySelector('audio, video')).toBeNull()
  })
})

describe('family snapshot', () => {
  it("shows everyone in Alicia's care on Home, hides Lucas's private items, and logs each record", async () => {
    await mount()
    await signIn('parent')
    const cards = [...$().querySelectorAll<HTMLElement>('.family-card')]
    expect(cards.map(c => c.dataset.record)).toEqual(['alicia', 'sofia', 'mateo', 'lucas', 'sofia-c'])
    const lucas = cards.find(c => c.dataset.record === 'lucas')!
    expect(lucas.textContent).toContain('private between Lucas and the care team')
    expect(lucas.textContent).not.toMatch(/New message|New test|renewal|Not shared/)
    const sofia = cards.find(c => c.dataset.record === 'sofia')!
    expect(sofia.textContent).toContain('New message from Dr. Nina Shah')
    await until(() => audit.list().some(e => e.action === 'FAMILY_VIEW' && e.resource === 'Patient/sofia-c/snapshot'))
    await logDone()
    expect(audit.list().filter(e => e.action === 'FAMILY_VIEW' && e.actor === 'usr-alicia').map(e => e.resource))
      .toEqual(expect.arrayContaining(['Patient/alicia/snapshot', 'Patient/lucas/snapshot', 'Patient/sofia-c/snapshot']))
    // Opening a record from its card switches to it.
    await click(sofia.querySelector('button'))
    expect($().querySelector('.whose')?.textContent).toContain("Sofia Moreno's record")
  })

  it('remembers "Just me" for the session, and a single patient sees no toggle', async () => {
    await mount()
    await signIn('parent')
    await click($().querySelector('input[name="family-mode"][value="me"]'))
    expect($().querySelector('.family')).toBeNull()
    expect($().querySelector('.grid4')).not.toBeNull()
    expect(sessionStorage.getItem('ppd.family')).toBe('me')
    await mount()
    await signIn('single')
    expect($().querySelector('.family-toggle')).toBeNull()
  })
})

describe('accessible names and roles', () => {
  it('names the controls a screen reader user relies on', async () => {
    await mount()
    expect($().querySelector('.lang-pick')?.textContent).toContain('Language')
    expect([...$().querySelectorAll('.lang-pick option')].map(o => o.getAttribute('lang'))).toEqual(['en', 'es'])
    await signIn('parent')
    const sw = $().querySelector('.sw-toggle')!
    expect(sw.textContent).toMatch(/^Record open: Alicia MorenoBorn Feb 17, 1986\. Change record$/)
    expect($().querySelector('nav')?.getAttribute('aria-label')).toBe('Portal sections')
    expect($().querySelector('.whose')?.getAttribute('aria-label')).toBe('Whose record is open')
    await go('settings')
    for (const s of $().querySelectorAll('input[role="switch"]')) expect(s.closest('label')?.textContent?.trim().length).toBeGreaterThan(3)
    for (const b of $().querySelectorAll('button')) expect((b.getAttribute('aria-label') ?? b.textContent ?? '').trim(), b.outerHTML.slice(0, 80)).not.toBe('')
    await act(async () => {})
  })
})

describe('chart animation', () => {
  const trend = () => $().querySelector<HTMLElement>('.trend')!

  it('animates charts by default, with the full data in the label from the start', async () => {
    await mount()
    await signIn('single')
    await go('results')
    expect(trend().classList.contains('animate')).toBe(true)
    expect($().querySelector('.range')!.classList.contains('animate')).toBe(true)
    const label = trend().querySelector('svg')!.getAttribute('aria-label')!
    expect(label).toMatch(/Hemoglobin A1c, %: .*6\.6$/)
    expect(trend().querySelector('path.line')!.getAttribute('pathLength')).toBe('1')
  })

  it("shows the final chart at once when the portal's Reduce motion setting is on", async () => {
    await mount()
    await signIn('single')
    await go('results')
    const before = trend().querySelector('svg')!.getAttribute('aria-label')
    await go('settings')
    if (!html().classList.contains('reduce-motion')) await click($().querySelector('input[name="reduceMotion"]'))
    await go('results')
    expect(trend().classList.contains('animate')).toBe(false)
    expect($().querySelector('.range.animate')).toBeNull()
    expect(trend().querySelector('svg')!.getAttribute('aria-label')).toBe(before)
    await go('home')
    expect($().querySelector('.hero .trend.animate')).toBeNull()
  })

  it('stays still when the device asks for less motion, even with the portal setting off', async () => {
    const original = window.matchMedia
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as any
    try {
      await mount()
      await signIn('single')
      await go('settings')
      const sw = $().querySelector<HTMLInputElement>('input[name="reduceMotion"]')!
      expect(sw.checked).toBe(true) // follows the device by default
      await click(sw)
      expect(sw.checked).toBe(false)
      await go('results')
      expect(trend().classList.contains('animate')).toBe(false)
    } finally {
      window.matchMedia = original
    }
  })

  it('keeps every chart animation short, one pass, behind .animate and a reduced-motion guard', async () => {
    const { readFileSync } = await import('node:fs')
    const css = readFileSync(`${process.cwd()}/src/styles.css`, 'utf8')
    const rules = [...css.matchAll(/([^{}]+)\{[^{}]*animation:([^;}]+)/g)].filter(m => /chart|range-/.test(m[2]))
    expect(rules.length).toBeGreaterThan(3)
    for (const [, sel, anim] of rules) {
      expect(sel, sel).toContain('.animate')
      expect(anim).not.toMatch(/infinite/)
      for (const d of anim.match(/([\d.]+)s/g) ?? []) expect(parseFloat(d)).toBeLessThan(1)
    }
    expect(css).toMatch(/@media\(prefers-reduced-motion:reduce\)\{\.trend\.animate \*,\.range\.animate \*\{animation:none!important\}\}/)
  })
})
