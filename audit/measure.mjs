/**
 * Tests both versions of the clinic site the same way in a real browser and
 * saves the numbers the audit page shows. Run it after changing either one:
 *   npm run build && npx vite preview --port 4198
 *   node audit/measure.mjs http://localhost:4198/
 * Needs Playwright with Chromium, which isn't one of this project's packages.
 */
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { PAGES, VERSIONS, fingerprint } from './pages.ts'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const base = new URL('audit/', process.argv[2] ?? 'http://localhost:4198/').href
const browser = await chromium.launch()
const open = async (v, page, wait = 0, options = {}) => {
  const p = await (await browser.newContext({ viewport: { width: 1280, height: 900 }, bypassCSP: true, ...options })).newPage()
  await p.goto(`${base}${v}/${page}.html`, { waitUntil: 'load' })
  await p.waitForTimeout(wait)
  return p
}
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']
const onStep = p => p.evaluate(() => { const e = document.activeElement; return { text: (e.getAttribute('aria-label') || e.textContent || e.id).trim().replace(/\s+/g, ' '), inMenu: Boolean(e.closest('#menu')), inBar: Boolean(e.closest('.demo-bar')), inBanner: Boolean(e.closest('.banner')), summary: e.matches('#menu summary'), start: e.matches('.btn, [name=been]'), body: e === document.body } })

const scan = async v => {
  let faults = 0, lowest = 99, images = 0, fileNames = 0, rules = new Set()
  for (const page of PAGES) {
    const p = await open(v, page, 2600)
    await p.evaluate(axe)
    const r = await p.evaluate(async tags => {
      const r = await axe.run(document, { runOnly: tags, resultTypes: ['violations', 'passes'] })
      const contrast = [...r.violations, ...r.passes].filter(x => x.id === 'color-contrast').flatMap(x => x.nodes).map(n => n.any[0]?.data?.contrastRatio).filter(Boolean)
      const imgs = [...document.querySelectorAll('.site img')]
      return { v: r.violations.map(x => [x.id, x.nodes.length]), low: Math.min(...contrast), images: imgs.length, bad: imgs.filter(i => !i.hasAttribute('alt') || /\d{3}|untitled|final/i.test(i.alt)).length }
    }, RULES)
    r.v.forEach(([id, n]) => { faults += n; rules.add(id) })
    lowest = Math.min(lowest, r.low); images += r.images; fileNames += r.bad
    await p.context().close()
  }
  return { faults, lowest, images, fileNames, rules: [...rules] }
}
const keyboard = async v => {
  // The banner: start on a link in the page, touch nothing, and see where the keyboard is four seconds later.
  let p = await open(v, 'providers')
  await p.locator('.bio').first().focus()
  await p.waitForTimeout(4000)
  const stolen = (await onStep(p)).inBanner
  // Skip to content, then count Tab presses to the first way to start a request.
  p = await open(v, 'request')
  await p.locator('.skip').focus()
  await p.keyboard.press('Enter')
  let skip = 0, at
  // The demo's own bar isn't part of the clinic site, so its links don't count.
  do { await p.keyboard.press('Tab'); at = await onStep(p); if (!at.inBar) skip++ } while (!at.start && skip < 60)
  // The menu: open it and press Tab 20 times.
  p = await open(v, 'request')
  await p.locator('[data-menu]').focus()
  await p.keyboard.press('Enter')
  await p.waitForTimeout(400)
  const parts = new Set(); let left = false
  for (let i = 0; i < 20; i++) { await p.keyboard.press('Tab'); const s = await onStep(p); if (s.summary && !left) parts.add(s.text); if (!s.inMenu && !s.body) left = true }
  const total = await p.locator('#menu summary').count()
  return { stolen, skip, left, parts: parts.size, total }
}
const behavior = async v => {
  let p = await open(v, 'index')
  const slide = () => p.evaluate(() => [...document.querySelectorAll('.slide')].findIndex(s => !s.hidden))
  const first = await slide()
  await p.waitForTimeout(3600)
  const moves = (await slide()) !== first
  await p.locator('#town').selectOption('Marsh Hollow')
  const told = await p.evaluate(() => [...document.querySelectorAll('[role=status],[aria-live]')].map(e => e.textContent).join(' '))
  p = await open(v, 'providers')
  const same = await p.locator('.site a').evaluateAll(l => l.filter(a => a.textContent.trim() === 'Read bio').length)
  const narrow = []
  for (const page of PAGES) { const q = await open(v, page, 0, { viewport: { width: 320, height: 640 } }); narrow.push(await q.evaluate(() => document.documentElement.scrollWidth - 320)); await q.context().close() }
  return { moves, told, same, narrow: Math.max(...narrow) }
}
const got = Object.fromEntries(await Promise.all(VERSIONS.map(async v => [v, Object.assign({}, ...await Promise.all([scan(v), keyboard(v), behavior(v)]))])))
await browser.close()

const row = (label, f) => ({ label, before: f(got.before), after: f(got.after) })
const rows = [
  row(`Faults found by an automated scan of ${PAGES.length} pages`, r => String(r.faults)),
  row('A notice takes the keyboard away while you’re using the page', r => r.stolen ? 'Yes' : 'No'),
  row('Tab presses from “Skip to content” to starting an appointment request', r => String(r.skip)),
  row('Faintest text (at least 4.5 to 1 is needed for normal text)', r => `${r.lowest} to 1`),
  row('Images described by a file name, or with no description setting', r => `${r.fileNames} of ${r.images}`),
  row('Provider links that all read “Read bio”', r => String(r.same)),
  row('Tab leaves the menu while it’s open', r => r.left ? 'Yes' : 'No'),
  row('Menu sections you can reach with Tab', r => `${r.parts} of ${r.total}`),
  row('Slides move by themselves', r => r.moves ? 'Yes' : 'No'),
  row('What the page says after you filter by town', r => r.told ? `“${r.told.trim()}”` : 'Nothing'),
]
console.log(JSON.stringify(got, null, 1))
if (got.before.narrow > 0 || got.after.narrow > 0) throw new Error('A page scrolls sideways at 320 pixels wide')
writeFileSync('audit/results.json', JSON.stringify({ date: new Date().toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'America/New_York' }), fingerprint: fingerprint(), rows }, null, 2) + '\n')
