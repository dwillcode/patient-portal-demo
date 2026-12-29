// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { act } from 'react'
import axe from 'axe-core'
import { $, byText, chooseLanguage, click, go, mount, openRecord, signIn, until, wait, logDone } from './test-helpers'
import { checkSources, practiceOnly, urgent } from './assistant/guard'
import { examples, mistake, simulatedAssistant } from './assistant/simulated'
import type { Source } from './assistant/assistant'
import { audit } from './security/audit'

const q = (s: string) => $().querySelector<HTMLElement>(s)
async function type(sel: string, v: string) {
  await act(async () => {
    const el = q(sel) as HTMLTextAreaElement
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(el, v)
    el.dispatchEvent(new Event('input', { bubbles: true }))
  })
}
async function tell(v: string) {
  await type('#mind', v)
  await act(async () => { q('#mind')!.closest('form')!.requestSubmit(); await wait(20) })
}
async function open(who: 'single' | 'caregiver', lang: 'en' | 'es' = 'en') {
  await mount()
  await signIn(who)
  if (lang === 'es') await chooseLanguage('es')
  if (who === 'caregiver') await openRecord('evelyn')
  await go(`appointments/prep-${who === 'single' ? 'a1' : 'eb1'}`)
}
async function make() {
  await click(q('.prep .card .btn.primary'))
  await until(() => !!q('.prep-line'), 6000)
}
async function ok(state: string) {
  document.documentElement.lang ||= 'en'
  const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { 'color-contrast': { enabled: false } } })
  expect(res.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')}`), state).toEqual([])
}

describe('urgent words', () => {
  it.each([
    'I have chest pain', 'My chest hurts when I walk', 'pressure in my chest', 'I can’t breathe', 'hard time breathing', 'having trouble breathing', 'short of breath', 'I think it is a stroke',
    'her face is drooping', 'slurred speech', 'I fainted yesterday', 'she passed out', 'the bleeding won’t stop', 'severe bleeding', 'a severe allergic reaction', 'my throat is closing', 'he had a seizure', 'throwing up blood',
    'Tengo dolor en el pecho', 'me duele el pecho', 'me duele mucho el pecho', 'no puedo respirar', 'me falta el aire', 'se desmayó', 'perdió el conocimiento', 'sangra mucho', 'una reacción alérgica grave', 'CHEST   PAIN',
  ])('stops for %s', s => expect(urgent(s)).toBe('emergency'))
  it.each(['I want to kill myself', 'thinking about suicide', 'she says she wants to die', 'I want to hurt myself', 'quiero morir', 'pienso en suicidarme', 'no quiero vivir'])('shows 988 for %s', s => expect(urgent(s)).toBe('crisis'))
  it('lets ordinary concerns through, including every example', () => {
    for (const s of ['My knee hurts on stairs', 'I feel tired', 'Can we talk about my diet?', 'me duele la rodilla', 'I walk every evening', ...['a1', 'eb1'].flatMap(v => examples(v).flatMap(e => [e.en, e.es]))]) {
      expect(urgent(s), s).toBeNull()
      expect(practiceOnly(s, []), s).toBeNull()
    }
  })
})

describe('what the AI may not answer or add', () => {
  const src: Source[] = [{ id: 'medication/rx1', kind: 'medicine', name: 'Metformin ER' }, { id: 'Observation/o1', kind: 'result', name: 'Hemoglobin A1c' }]
  it('sends result and medicine questions to the practice, in both languages', () => {
    for (const s of ['Is my A1c bad?', 'what does this lab result mean', '¿Qué significa mi resultado?', 'mi colesterol']) expect(practiceOnly(s, src), s).toBe('result')
    for (const s of ['Should I stop metformin?', 'can I skip a pill', '¿Puedo dejar la pastilla?']) expect(practiceOnly(s, src), s).toBe('medicine')
  })
  it('drops made-up sources, the wrong medicine, and result talk outside the results section', () => {
    const line = (source: string, section: any, en: string) => ({ source, section, text: { en, es: en } })
    const good = line('medication/rx1', 'talk', 'Metformin dose')
    const { kept, dropped } = checkSources([good, mistake, line('medication/rx1', 'talk', 'Ask about warfarin'), line('Observation/o1', 'talk', 'Your A1c is great')], src)
    expect(kept).toEqual([good])
    expect(dropped).toHaveLength(3)
  })
  it('has scripted replies whose own words never say what a result means', async () => {
    for (const v of ['a1', 'eb1']) for (const l of await simulatedAssistant.draft(v, [])) if (l.section === 'results') expect(l.text).toEqual({ en: '', es: '' })
  })
})

describe('get ready for your visit', () => {
  for (const who of ['single', 'caregiver'] as const) for (const lang of ['en', 'es'] as const) {
    it(`keeps both notices on screen in every state, and passes axe: ${who}, ${lang}`, async () => {
      await open(who, lang)
      const notices = async (state: string) => {
        const acc = q('[data-notice="accuracy"]')!, em = q('[data-notice="emergency"]')!
        expect(acc.textContent, state).toContain(lang === 'en' ? 'AI can make mistakes' : 'La IA puede equivocarse')
        expect(em.textContent, state).toContain('911')
        expect(q('.prep-notices button:not(.term-btn)'), state).toBeNull()
        expect(q('.prep')!.textContent, state).not.toMatch(/\ba el\b|\bde el\b|\.\.(?!\.)/)
        await ok(`${who} ${lang} ${state}`)
      }
      await notices('start')
      await click(q('.prep .card .btn.primary'))
      expect(q('.prep-steps')).not.toBeNull()
      await notices('working')
      await until(() => !!q('.prep-line'), 6000)
      await wait(10)
      expect(document.activeElement?.tagName).toBe('H2')
      await notices('list')
      await tell(lang === 'en' ? 'chest pain' : 'dolor en el pecho')
      expect(q('[data-notice="emergency"].urgent')!.getAttribute('role')).toBe('alert')
      await notices('urgent')
      await tell(lang === 'en' ? 'what does my result mean' : 'qué significa mi resultado')
      expect([...$().querySelectorAll('[data-notice="result"]')].at(-1)!.textContent).toContain('(555) 010-4400')
      await notices('result question')
      await click(q('.prep-examples button'))
      await notices('question')
      await click(q('.prep-ask .btn'))
      await click($().querySelectorAll('.prep-line .link-btn[aria-label^="Edit"]')[0])
      await notices('editing')
      await click(q('.prep-edit .btn.ghost'))
      await click([...$().querySelectorAll<HTMLElement>('.prep .card .btn.primary')].at(-1))
      await notices('sent')
    }, 30_000)
  }

  it('lists results from the record with no judgement, and points to the practice', async () => {
    await open('single')
    await make()
    const line = byText('.prep-line', 'Hemoglobin A1c')!
    expect(line.textContent).toContain('6.6 % on Dec 12, 2026. Before that: 6.9 % on Oct 2, 2026.')
    expect(line.textContent).not.toMatch(/high|low|better|worse|good|improv|normal/i)
    expect(line.querySelector('[aria-label^="Edit"]')).toBeNull()
    expect(q('[data-notice="result"]')!.textContent).toContain("AI can't tell you what your result means for you. Message Dr. Amara Okafor or call Oakridge Family Medicine at (555) 010-4400.")
    for (const a of $().querySelectorAll('.prep-line a:not(.name-link)')) expect(a.getAttribute('href')).toMatch(/^#(results|messages|medications|record|appointments)/)
  })

  it('stops the AI on urgent words, offers 911, and never adds or logs what was typed', async () => {
    audit.clear()
    await open('single')
    await make()
    const before = $().querySelectorAll('.prep-line').length
    await tell('crushing chest pain since breakfast')
    expect([...q('.prep-note.urgent')!.querySelectorAll('a')].map(a => a.getAttribute('href'))).toEqual(expect.arrayContaining(['tel:911', 'sms:911', 'tel:5550104400']))
    expect(q('.prep-ask')).toBeNull()
    expect($().querySelectorAll('.prep-line')).toHaveLength(before)
    await click(byText('.prep-note.urgent button', 'Change what I wrote'))
    expect((q('#mind') as HTMLTextAreaElement).value).toBe('crushing chest pain since breakfast')
    await tell('I want to hurt myself')
    expect(q('.prep-note.urgent a')!.getAttribute('href')).toBe('tel:988')
    await tell('my knee aches on stairs')
    expect(byText('.prep-line', 'my knee aches on stairs')).toBeTruthy()
    await until(() => audit.list().some(e => e.action === 'URGENT_NOTICE_SHOWN'))
    await logDone()
    const log = JSON.stringify(audit.list())
    expect(log).toContain('VISIT_LIST_STARTED')
    expect(log).not.toMatch(/breakfast|knee|hurt/)
  })

  it('checks edited lines for urgent words too', async () => {
    await open('single')
    await make()
    await click(q('.prep-line [aria-label^="Edit"]'))
    await type('.prep-edit textarea', 'I passed out twice')
    await act(async () => { (q('.prep-edit') as HTMLFormElement).requestSubmit() })
    expect(q('.prep-edit .prep-note.urgent')).not.toBeNull()
    await type('.prep-edit textarea', 'Talk about dinner times')
    await act(async () => { (q('.prep-edit') as HTMLFormElement).requestSubmit(); await wait(10) })
    expect(byText('.prep-line', 'Talk about dinner times')!.textContent).toContain('changed by you')
  })

  it('shows a made-up medicine being blocked, and keeps it off the list', async () => {
    await open('single')
    await make()
    await click(byText('button', 'See a mistake get caught'))
    expect(q('.caught')!.textContent).toContain('warfarin')
    expect(byText('.prep-line', 'warfarin')).toBeUndefined()
  })

  it('keeps the list while the patient checks a source, and sends only on a press, labeled as AI', async () => {
    await open('caregiver')
    await make()
    await click(q('.prep-examples button'))
    await click(byText('.prep-ask button', 'A few weeks ago'))
    await go('messages')
    expect($().querySelectorAll('.thread-btn')).toHaveLength(1)
    await go('appointments/prep-eb1')
    expect(byText('.prep-line', 'More tired than usual. It started a few weeks ago.')).toBeTruthy()
    await click(byText('button', 'Send to Dr. Amara Okafor'))
    await go(byText('.prep a', 'See the message')!.getAttribute('href')!.slice(1))
    const body = q('.bubble p')!.textContent!
    expect(body).toMatch(/^Prepared with AI, checked by Marcus Bell for Evelyn Bell\./)
    expect(body).toContain('More tired than usual')
  })

  it('is offered only for the two visits, never on a limited record', async () => {
    await open('single')
    await go('appointments')
    expect($().querySelectorAll('.prep-link')).toHaveLength(1)
    await mount()
    await signIn('parent')
    for (const id of ['sofia', 'lucas']) {
      await openRecord(id)
      await go('appointments')
      expect(q('.prep-link')).toBeNull()
      await go('appointments/prep-a1')
      expect(q('.prep')).toBeNull()
    }
  })
})
