/**
 * Records the clips on the work page from the real portal, and takes the two
 * pictures at its top from the audit demo. With no names it records only the
 * clips that are out of date.
 *   npm run build && npx vite preview --port 4198
 *   node work/record.mjs [access next result family helper | all]
 * Needs Playwright with Chromium, and ffmpeg. Neither is a package here.
 */
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CLIPS } from './clips.mjs'
import { PROBLEMS, readClips, stamp } from './problems.ts'
import { TRIES } from '../src/tries.ts'

const { chromium } = createRequire(import.meta.url)('playwright')
const base = 'http://localhost:4198/', out = 'public/work/clips', W = 1024, H = 640
const names = process.argv.slice(2), saved = readClips()
const todo = PROBLEMS.filter(p => names.includes('all') || (names.length ? names.includes(p.id) : saved[p.id]?.stamp !== stamp(p)))
mkdirSync(out, { recursive: true })
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args])
const browser = await chromium.launch()

/** Shows where the pointer is, since a recording has none. */
const ring = () => {
  const make = () => { if (document.getElementById('clip-ring')) return; const r = document.createElement('div'); r.id = 'clip-ring'; Object.assign(r.style, { position: 'fixed', left: '50%', top: '60%', width: '34px', height: '34px', margin: '-17px', borderRadius: '50%', border: '4px solid #17233f', boxShadow: '0 0 0 3px #f6b93b', background: '#f6b93b55', zIndex: 99999, pointerEvents: 'none', transition: 'left .55s ease-out, top .55s ease-out, transform .15s ease-out' }); document.documentElement.append(r) }
  if (document.documentElement) make(); document.addEventListener('DOMContentLoaded', make)
}

const record = async p => {
  const dir = mkdtempSync(join(tmpdir(), 'clip-'))
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, colorScheme: 'light', bypassCSP: true })).newPage()
  page.setDefaultTimeout(10_000)
  const rest = ms => page.waitForTimeout(ms)
  const signIn = async (id, hash) => {
    await page.click(`[data-persona=${id}]`)
    await page.fill('#otp', await page.textContent('.code-demo strong'))
    await page.press('#otp', 'Enter')
    await page.waitForSelector('.shell')
    await page.evaluate(h => { location.hash = h }, hash)
    await page.waitForTimeout(900)
    await page.addStyleTag({ content: '.toasts{display:none!important}' })
  }
  await page.goto(base)
  await signIn(TRIES[p.id].persona, TRIES[p.id].hash)
  await page.evaluate(ring)

  // Pictures of the page as it changes, each with the time it was taken. Time spent in `skip` doesn't count.
  const shots = [], cues = []
  let from = 0, off = 0, paused = false, n = 0
  const at = () => (performance.now() - from - off) / 1000
  const cdp = await page.context().newCDPSession(page)
  cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
    if (paused) return
    const file = join(dir, `${String(n++).padStart(5, '0')}.jpg`)
    writeFileSync(file, Buffer.from(data, 'base64'))
    shots.push([file, at()])
  })
  from = performance.now()
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: W * 1.5, maxHeight: H * 1.5 })
  await rest(300)
  const move = async el => {
    const b = await el.boundingBox()
    await page.evaluate(([x, y]) => { const r = document.getElementById('clip-ring'); r.style.left = `${x}px`; r.style.top = `${y}px` }, [b.x + Math.min(b.width / 2, 120), b.y + b.height / 2])
    await rest(650)
  }
  const show = async el => { await el.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await rest(900) }
  const tap = async el => {
    const b = await el.boundingBox()
    if (!b || b.y < 110 || b.y + b.height > H - 20) await show(el)
    await move(el)
    await page.evaluate(() => { const r = document.getElementById('clip-ring'); r.style.transform = 'scale(.7)'; setTimeout(() => { r.style.transform = '' }, 180) })
    await el.click()
    await rest(350)
  }
  let picture = 0
  const point = async el => { await show(el); const b = await el.boundingBox(); await page.evaluate(([x, y]) => { const r = document.getElementById('clip-ring'); r.style.left = `${x}px`; r.style.top = `${y}px` }, [b.x - 26, b.y + b.height / 2]); await rest(650) }
  await CLIPS[p.id]({
    page, tap, point, poster: () => { picture = at() + 0.4 }, show, rest, signIn, say: text => cues.push([at(), text]),
    type: async (el, text) => { await show(el); await move(el); await el.click(); await el.pressSequentially(text, { delay: 70 }) },
    skip: async f => { paused = true; const t = performance.now(); await f(); off += performance.now() - t; paused = false; await page.evaluate(() => { document.body.style.outline = '0 solid transparent' }); shots.push([await still(), at()]) },
  })
  async function still() { const file = join(dir, `${String(n++).padStart(5, '0')}.jpg`); await page.screenshot({ path: file, type: 'jpeg', quality: 95 }); return file }
  const end = at()
  await cdp.send('Page.stopScreencast')
  await page.context().close()

  shots.sort((a, b) => a[1] - b[1])
  shots[0][1] = 0
  const list = shots.map(([f, t], i) => `file '${f}'\nduration ${Math.max(0.001, (shots[i + 1]?.[1] ?? end) - t).toFixed(3)}`).join('\n') + `\nfile '${shots.at(-1)[0]}'\n`
  writeFileSync(join(dir, 'list.txt'), list)
  ffmpeg('-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'scale=1280:800:flags=lanczos,fps=25,format=yuv420p', '-c:v', 'libx264', '-crf', '24', '-preset', 'slow', '-movflags', '+faststart', '-an', `${out}/${p.id}.mp4`)
  const time = s => `00:00:${s.toFixed(3).padStart(6, '0')}`
  writeFileSync(`${out}/${p.id}.vtt`, 'WEBVTT\n\n' + cues.map(([t, text], i) => `${time(t)} --> ${time((cues[i + 1]?.[0] ?? end) - 0.05)}\n${text}\n`).join('\n'))
  ffmpeg('-ss', String(picture || Math.max(0, end - 0.6)), '-i', `${out}/${p.id}.mp4`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', `${out}/${p.id}.webp`)
  rmSync(dir, { recursive: true })
  saved[p.id] = { stamp: stamp(p), seconds: Math.round(end) }
  console.log(p.id, end.toFixed(1), 's', shots.length, 'frames')
}
/** One provider from the audit demo, as each version shows them. */
const fix = async v => {
  const page = await (await browser.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 3, colorScheme: 'light' })).newPage()
  await page.goto(`${base}audit/${v}/providers.html`)
  await page.evaluate(() => document.fonts.ready)
  const png = join(tmpdir(), `fix-${v}.png`)
  await page.locator('.people li').first().screenshot({ path: png })
  ffmpeg('-i', png, '-c:v', 'libwebp', '-quality', '88', `public/work/fix-${v}.webp`)
  rmSync(png)
  await page.context().close()
}
await Promise.all(['before', 'after'].map(fix))
// Two at a time, so the recordings stay smooth.
const queue = [...todo]
await Promise.all([0, 1].map(async () => { while (queue.length) await record(queue.shift()) }))
await browser.close()
writeFileSync('work/clips.json', JSON.stringify(Object.fromEntries(PROBLEMS.filter(p => saved[p.id]).map(p => [p.id, saved[p.id]])), null, 2) + '\n')
