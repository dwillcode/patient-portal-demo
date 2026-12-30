// @vitest-environment jsdom
/** Estimates, payment plans and simulated payments. */
import { describe, expect, it } from 'vitest'
import axe from 'axe-core'
import { $, byText, chooseLanguage, click, go, mount, openRecord, setValue, signIn, until, logDone } from './test-helpers'
import { audit } from './security/audit'
import { canPlan, ESTIMATE_TYPES, estimatesFor, planMonths, schedule, settle } from './bills'
import { personaById, records } from './data/households'
import { dataEs } from './i18n/data-es'
import { DEFAULT_CONFIG } from './config/schema'
import { PUBLISHED_KEY } from './config/live'

const q = (s: string) => $().querySelector<HTMLElement>(s)
const axeOk = async () => expect((await axe.run($(), { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html}`)).toEqual([])
const pick = (name: string, v: string | number) => click(q(`input[name="${name}"][value="${v}"]`))

describe('the sums', () => {
  it('splits any amount into months that add up to the cent', () => {
    for (const total of [25, 30, 45, 100, 99.99, 33.34]) for (const m of [2, 3, 4, 5, 6]) {
      const s = schedule(total, m)
      expect(s).toHaveLength(m)
      expect(Math.round(s.reduce((n, i) => n + i.amount * 100, 0))).toBe(Math.round(total * 100))
    }
    expect(schedule(45, 2).map(i => i.date)).toEqual(['2026-12-17', '2027-01-17'])
    expect(schedule(90, 3, new Date('2026-12-31T10:00')).map(i => i.date)).toEqual(['2026-12-31', '2027-01-31', '2027-02-28'])
    expect(planMonths(45)).toEqual([2, 3, 4]); expect(planMonths(15)).toEqual([])
  })
  it('never estimates that someone pays more than the price, and translates every visit type', () => {
    for (const p of ['okafor', 'shah']) for (const e of estimatesFor(p)) { expect(e.low).toBeLessThanOrEqual(e.high); expect(e.high).toBeLessThan(e.charge) }
    expect(ESTIMATE_TYPES.filter(s => !(s in dataEs))).toEqual([])
  })
  it('settles only the bills that were paid', () => {
    const s = records.jordan.statements
    expect(settle(s, []).map(x => x.status)).toEqual(s.map(x => x.status))
    expect(settle(s, [{ id: 'p', date: '', amount: 45, bills: ['s1'], by: 'Jordan Rivera' }]).map(x => x.status)).toEqual(['Paid', 'Paid', 'Paid'])
  })
  it('lets a parent, but not a caregiver, start a plan', () => {
    expect(canPlan(personaById('parent').access.find(a => a.recordId === 'mateo')!)).toBe(true)
    expect(canPlan(personaById('caregiver').access.find(a => a.recordId === 'evelyn')!)).toBe(false)
  })
})

describe('paying', () => {
  it('pays in full after a check step, and updates the balance everywhere', async () => {
    await mount(); await signIn('single'); await go('billing')
    await go(byText('.balance a', 'Pay online')!.getAttribute('href')!.slice(1))
    expect($().textContent).toContain('No money moves')
    expect([...$().querySelectorAll<HTMLInputElement>('main input')].every(i => i.type === 'radio')).toBe(true) // nowhere to type a card
    await axeOk()
    await click(byText('button', 'Review payment'))
    expect(document.activeElement?.textContent).toBe('Check before you pay')
    await logDone()
    expect(audit.list().some(e => e.action === 'PAYMENT_MADE')).toBe(false)
    await click(byText('button', 'Go back and change')); expect(document.activeElement?.textContent).toBe('Choose how to pay')
    await click(byText('button', 'Review payment')); await axeOk()
    await click(byText('button', 'Pay $45.00'))
    await until(() => q('h1')?.textContent === 'Payment receipt')
    expect(document.activeElement).toBe(q('h1')); expect($().textContent).toContain('No money moved'); await axeOk()
    await until(() => audit.list().some(e => e.action === 'PAYMENT_MADE'))
    await logDone()
    expect(audit.list().find(e => e.action === 'PAYMENT_MADE')!.resource).toBe('Patient/jordan/billing/s1')
    await go('billing')
    expect(q('.balance')!.textContent).toContain('$0.00'); expect(q('.balance')!.classList.contains('due')).toBe(false)
    expect(byText('.balance a', 'Pay online')).toBeUndefined()
    expect(byText('.card a', 'Payment receipt')).toBeTruthy()
    await go('home'); expect(byText('.tile', 'Balance')!.textContent).toContain('$0.00')
    await go('billing/pay'); expect($().textContent).toContain('Nothing is due.'); expect(q('form.pay')).toBeNull()
  })

  it('previews and starts a plan, then shows what is left', async () => {
    await mount(); await signIn('single'); await go('billing/pay')
    await pick('way', 'plan'); await pick('months', 3)
    expect([...$().querySelectorAll('.pay ol li')].map(l => l.textContent)).toEqual(['Today: $15.00', 'Jan 17, 2027: $15.00', 'Feb 17, 2027: $15.00'])
    await axeOk()
    await click(byText('button', 'Review payment')); await click(byText('button', 'Pay $15.00 and start the plan'))
    await until(() => q('h1')?.textContent === 'Payment plan receipt')
    await go('billing')
    expect(q('.balance')!.textContent).toContain('Due now'); expect(q('.balance')!.textContent).not.toContain('You owe')
    expect(q('.balance')!.textContent).toContain('Payment plan: $30.00 left. Next payment: $15.00 on Jan 17, 2027.')
    expect(q('.balance')!.classList.contains('due')).toBe(false)
    expect(q('table')!.textContent).toContain('On a payment plan')
    await go('home'); expect(byText('.tile', 'Balance')!.textContent).toContain('$30.00 left on a payment plan')
  })

  it("lets a caregiver pay in full only, and keeps each record's payments apart", async () => {
    await mount(); await signIn('caregiver'); await openRecord('evelyn'); await go('billing/pay')
    expect(q('input[name=way]')).toBeNull(); expect($().textContent).toContain('Only Evelyn can start a payment plan')
    await click(byText('button', 'Review payment')); await click(byText('button', 'Pay $25.00'))
    await until(() => q('h1')?.textContent === 'Payment receipt')
    expect($().textContent).toContain('Marcus Bell')
    await openRecord('marcus'); await go('billing'); expect(byText('.card a', 'Payment receipt')).toBeUndefined()
  })

  it('works in Spanish, and shows the phone number when the practice turns paying off', async () => {
    await mount(); await signIn('single'); await chooseLanguage('es'); await go('billing/pay')
    expect(q('h1')!.textContent).toBe('Pagar una factura'); await axeOk()
    await mount(); localStorage.setItem(PUBLISHED_KEY, JSON.stringify({ ...DEFAULT_CONFIG, features: { ...DEFAULT_CONFIG.features, payments: false } }))
    await mount({ keepStorage: true }); await signIn('single'); await go('billing')
    expect(byText('.balance a', 'Pay online')).toBeUndefined(); expect(q('.balance a[href^="tel:"]')).toBeTruthy()
    await go('billing/pay'); expect(q('form.pay')).toBeNull()
  })
})

describe('estimates', () => {
  it('says it is not a bill, and reads out the result', async () => {
    await mount(); await signIn('single'); await go('billing/estimate')
    expect($().textContent).toContain('This is an estimate, not a bill.')
    await setValue(q('select[name=estimate]') as HTMLSelectElement, 'follow-up')
    const out = q('.estimate')!
    expect(out.textContent).toContain('$25.00 to $45.00'); expect(out.closest('[aria-live=polite]')).toBeTruthy()
    await axeOk()
  })
})
