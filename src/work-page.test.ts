// @vitest-environment jsdom
/** The page about my work: passes axe, its links and clips are real and current, and its numbers come only from a fully passing run. */
import { expect, it } from 'vitest'
import axe from 'axe-core'
import { existsSync, readFileSync } from 'node:fs'
import { checksHtml } from '../checks'
import { files } from '../audit/pages'
import { STOPS, type StopId } from './guide/stops'
import { fill, PROBLEMS, readClips, readStopClips, stamp, stopStamp } from '../work/problems'
import { personas } from './data/households'
import { TRIES } from './tries'

const page = fill(readFileSync('work/index.html', 'utf8'))
const load = (html: string) => { document.documentElement.lang = 'en'; document.head.innerHTML = '<title>Work</title>'; document.body.innerHTML = html.replace(/[\s\S]*<body>|<\/body>[\s\S]*/g, '') }
const checks = { tests: 1234, scans: 56, packages: ['react', 'react-dom'], date: new Date('2026-12-30T12:00:00Z'), runUrl: 'https://github.com/x/y/actions/runs/1' }

it('passes axe with and without the numbers', async () => {
  for (const html of [page.replace('<!--checks-->', ''), page.replace('<!--checks-->', checksHtml(checks))]) {
    load(html)
    expect((await axe.run(document, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => `${v.id}: ${v.nodes[0].html.slice(0, 90)}`)).toEqual([])
  }
  expect(document.querySelector('.checks')!.textContent).toMatch(/December 30, 2026[\s\S]*1,234[\s\S]*56/)
  expect(document.querySelector('.checks a')!.getAttribute('href')).toBe(checks.runUrl)
})
it('has working links, and pictures with descriptions', () => {
  load(page)
  for (const a of document.querySelectorAll('a')) {
    const h = a.getAttribute('href')!
    if (h.startsWith('#')) expect(document.querySelector(h), h).not.toBeNull()
    else if (h.startsWith('https://github.com/dwillcode/patient-portal-demo/blob/main/')) expect(existsSync(h.split('/main/')[1]), h).toBe(true)
    else if (/^\.\.\/audit\/\w+\/$/.test(h)) expect(files()).toHaveProperty([`${h.slice(9)}index.html`])
    else if (h.startsWith('tel:')) expect(a.textContent!.replace(/\D/g, '')).toBe(h.replace('tel:+1', ''))
    else if (!h.startsWith('https://')) expect(h).toMatch(/^\.\.\/(admin\/|audit\/|\?try=\w+#[\w/?=-]+)?$/)
  }
  for (const i of document.querySelectorAll('img')) { expect(existsSync(`public${i.getAttribute('src')}`)).toBe(true); expect(i.alt.length).toBeGreaterThan(20) }
  expect(readFileSync('features/index.html', 'utf8')).toContain('../work/')
})
it('has a current clip for every problem, which waits for Play and has captions', () => {
  load(page)
  const clips = readClips()
  expect(PROBLEMS.map(p => p.id).sort()).toEqual(Object.keys(TRIES).sort())
  for (const p of PROBLEMS) {
    expect(clips[p.id]?.stamp, `The "${p.id}" clip shows an older version. Build, preview on port 4198, then run node work/record.mjs.`).toBe(stamp(p))
    expect(clips[p.id].seconds).toBeLessThanOrEqual(20)
    for (const ext of ['mp4', 'vtt', 'webp']) expect(existsSync(`public/work/clips/${p.id}.${ext}`)).toBe(true)
    const v = document.querySelector<HTMLVideoElement>(`#${p.id} video`)!
    expect([v.hasAttribute('autoplay'), v.controls, v.getAttribute('preload')]).toEqual([false, true, 'none'])
    expect(v.querySelector('track[kind=captions][default]')).not.toBeNull()
    expect(personas.some(x => x.id === TRIES[p.id].persona)).toBe(true)
  }
})
it('has a current clip for every tour popup, in both languages', () => {
  const clips = readStopClips()
  for (const id of Object.keys(STOPS) as StopId[]) {
    expect(clips[id], `The "${id}" popup's clip shows an older version. Build, preview on port 4198, then run node work/record.mjs.`).toBe(stopStamp(id))
    for (const f of ['en.mp4', 'en.webp', 'es.mp4', 'es.webp']) expect(existsSync(`public/stops/${id}.${f}`), `${id}.${f}`).toBe(true)
  }
})
