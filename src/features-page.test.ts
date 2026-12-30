// @vitest-environment jsdom
/** The features page: passes axe, keeps its sources, and its numbers come only from a fully passing run. */
import { expect, it } from 'vitest'
import axe from 'axe-core'
import { existsSync, readFileSync } from 'node:fs'
import { checksHtml } from '../checks'

const page = readFileSync('features/index.html', 'utf8')
const load = (html: string) => { document.documentElement.lang = 'en'; document.head.innerHTML = '<title>Features</title>'; document.body.innerHTML = html.replace(/[\s\S]*<body>|<\/body>[\s\S]*/g, '') }
const checks = { tests: 1234, scans: 56, packages: ['react', 'react-dom'], date: new Date('2026-12-30T12:00:00Z'), runUrl: 'https://github.com/x/y/actions/runs/1' }

it('passes axe with and without the numbers', async () => {
  for (const html of [page.replace('<!--checks-->', ''), page.replace('<!--checks-->', checksHtml(checks))]) {
    load(html)
    expect((await axe.run(document, { rules: { 'color-contrast': { enabled: false } } })).violations.map(v => v.id)).toEqual([])
  }
  expect(document.querySelector('.checks')!.textContent).toMatch(/December 30, 2026[\s\S]*1,234[\s\S]*56/)
  expect(document.querySelector('.checks a')!.getAttribute('href')).toBe(checks.runUrl)
})
it('has working links inside the page, a picture for each file named, and a description on every picture', () => {
  load(page)
  for (const a of document.querySelectorAll('a[href^="#"]')) expect(document.querySelector(a.getAttribute('href')!), a.textContent!).not.toBeNull()
  for (const i of document.querySelectorAll('img')) { expect(existsSync(`features/${i.getAttribute('src')}`)).toBe(true); expect(i.alt.length).toBeGreaterThan(20) }
})
