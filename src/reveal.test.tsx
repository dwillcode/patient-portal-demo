// @vitest-environment jsdom
/** Opening and closing: jsdom can't animate, so a stand-in for Element.animate records each run and lets the test finish it. */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { readFileSync } from 'node:fs'
import { Reveal, RevealList } from './components/Reveal'

;(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true
type Run = { el: Element; opts: KeyframeAnimationOptions; onfinish: (() => void) | null; playState: string; cancel: () => void }
let runs: Run[], root: Root, host: HTMLElement
const show = (ui: React.ReactNode) => act(async () => root.render(ui))
const finish = (r: Run) => act(async () => { r.playState = 'finished'; r.onfinish?.() })
beforeEach(() => {
  runs = []
  ;(Element.prototype as any).animate = function (this: Element, _: unknown, opts: KeyframeAnimationOptions) {
    const r: Run = { el: this, opts, onfinish: null, playState: 'running', cancel() { r.playState = 'idle' } }
    runs.push(r); return r
  }
  host = document.body.appendChild(document.createElement('div')); root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount()); host.remove()
  delete (Element.prototype as any).animate
  document.documentElement.className = ''
})

describe('Reveal', () => {
  it('leaves content alone when the page opens with it', async () => { await show(<Reveal>{<p>Hi</p>}</Reveal>); expect(runs).toHaveLength(0); expect(host.textContent).toBe('Hi') })
  it('eases in, then stays usable; eases out inert, then leaves the page', async () => {
    await show(<Reveal>{false}</Reveal>); expect(host.innerHTML).toBe('')
    await show(<Reveal>{<button>Go</button>}</Reveal>)
    expect(runs[0].opts).toMatchObject({ duration: 200, easing: 'ease-out' })
    expect(host.querySelector('[inert]')).toBeNull()
    await finish(runs[0])
    await show(<Reveal>{null}</Reveal>)
    expect(runs[1].opts).toMatchObject({ duration: 150, easing: 'ease-out' })
    expect(host.querySelector('[inert] button')).not.toBeNull()
    await finish(runs[1]); expect(host.innerHTML).toBe('')
  })
  it('turns around when it reopens half way through closing', async () => {
    await show(<Reveal>{<p>A</p>}</Reveal>); await show(<Reveal>{null}</Reveal>); await show(<Reveal>{<p>B</p>}</Reveal>)
    expect(runs[0].playState).toBe('idle')
    await finish(runs[1])
    expect(host.textContent).toBe('B'); expect(host.querySelector('[inert]')).toBeNull()
  })
  it('shows and hides at once with Reduce motion on, or when the device asks', async () => {
    document.documentElement.classList.add('reduce-motion')
    await show(<Reveal>{null}</Reveal>); await show(<Reveal>{<p>A</p>}</Reveal>); expect(host.textContent).toBe('A')
    await show(<Reveal>{null}</Reveal>); expect(host.innerHTML).toBe('')
    document.documentElement.className = ''
    const was = window.matchMedia
    window.matchMedia = (() => ({ matches: true })) as never
    try { await show(<Reveal>{<p>A</p>}</Reveal>); await show(<Reveal>{null}</Reveal>); expect(host.innerHTML).toBe('') } finally { window.matchMedia = was }
    expect(runs).toHaveLength(0)
  })
  it('keeps a removed list item in its place until it has eased out', async () => {
    const list = (...k: string[]) => <ul><RevealList as="li">{k.map(x => <b key={x}>{x}</b>)}</RevealList></ul>
    await show(list('a', 'b', 'c')); expect(runs).toHaveLength(0)
    await show(list('a', 'c', 'd'))
    expect(host.textContent).toBe('abcd'); expect(host.querySelector('[inert]')!.textContent).toBe('b')
    await finish(runs.find(r => r.el.textContent === 'b')!); await show(list('a', 'c', 'd'))
    expect(host.textContent).toBe('acd')
  })
})

it('uses ease-out for every transition, and Reduce motion turns them all off', () => {
  const css = ['src/styles.css', 'src/admin/admin.css'].map(f => readFileSync(`${process.cwd()}/${f}`, 'utf8')).join('\n')
  const all = [...css.matchAll(/[{;]transition:([^;}]+)/g)].map(m => m[1]).filter(v => !v.startsWith('none'))
  expect(all.length).toBeGreaterThan(3)
  for (const v of all) for (const part of v.split(',')) if (!part.includes('allow-discrete')) expect(part, v).toContain('ease-out')
  expect(css).toMatch(/@media\(prefers-reduced-motion:reduce\)\{\*,\*::before,\*::after\{transition:none!important/)
  expect(css).toMatch(/\.reduce-motion \*[^{]*\{animation:none!important;transition:none!important/)
})
