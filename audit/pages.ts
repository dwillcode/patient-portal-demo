/**
 * The before-and-after demo: a made-up clinic's website, built twice from the
 * same content. "Before" has the 12 problems from the audit on /audit/.
 * "After" fixes them. Wherever the two differ, the code asks `fix`, so this
 * file is also the list of changes. Everything here is made up.
 */
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

export type Version = 'before' | 'after'
export const VERSIONS: Version[] = ['before', 'after']

/* 4. `file` is a photo description left as a file name. About half the photos had one, so about half do here. */
interface Clinic { id: string; name: string; town: string; street: string; phone: string; hours: string; file?: string; paint: [string, string] }
const CLINICS: Clinic[] = [
  { id: 'orchard', name: 'Orchard Street Clinic', town: 'Alder Point', street: '214 Orchard Street', phone: '(555) 555-0141', hours: 'Monday to Friday, 8 am to 5 pm', file: '214 - 600x400', paint: ['#d9a066', '#7a4a2b'] },
  { id: 'harbor', name: 'Harbor Road Clinic', town: 'Alder Point', street: '80 Harbor Road', phone: '(555) 555-0142', hours: 'Monday to Saturday, 8 am to 7 pm', paint: ['#8fb0c4', '#3d5a6c'] },
  { id: 'mill', name: 'Old Mill Clinic', town: 'Marsh Hollow', street: '19 Mill Lane', phone: '(555) 555-0143', hours: 'Monday to Friday, 9 am to 6 pm', file: 'P1030882', paint: ['#b5665a', '#5c2f2a'] },
  { id: 'fairground', name: 'Fairground Clinic', town: 'Marsh Hollow', street: '602 Fairground Avenue', phone: '(555) 555-0144', hours: 'Monday to Friday, 8 am to 5 pm', paint: ['#a9b97c', '#4f5c2f'] },
  { id: 'school', name: 'Tamarack School Clinic', town: 'Tamarack', street: '5 School Road', phone: '(555) 555-0145', hours: 'School days, 8 am to 3 pm', file: 'Untitled design (4)', paint: ['#e3c567', '#7c6221'] },
]
interface Provider { id: string; name: string; short: string; creds: string; care: string; clinic: string; file?: string; skin: string; hair: string; cut: number; bio: string }
const PROVIDERS: Provider[] = [
  { id: 'okafor', name: 'Dr. Ngozi Okafor', short: 'Dr. Okafor', creds: 'MD, family medicine', care: 'Family medicine', clinic: 'orchard', file: 'DSC_0417', skin: '#7b4a2e', hair: '#1d1512', cut: 0, bio: 'looks after whole families, from newborns to grandparents, and has a special interest in diabetes care.' },
  { id: 'lindqvist', name: 'Dr. Per Lindqvist', short: 'Dr. Lindqvist', creds: 'DO, family medicine', care: 'Family medicine', clinic: 'mill', file: 'DSC_0422 (2)', skin: '#f0c8a8', hair: '#b9b2a8', cut: 1, bio: 'sees adults and teenagers, and helps patients who live with long-term pain.' },
  { id: 'castellanos', name: 'Marisol Castellanos', short: 'Marisol Castellanos', creds: 'FNP, nurse practitioner', care: 'Family medicine', clinic: 'harbor', skin: '#c98d62', hair: '#2b1a14', cut: 2, bio: 'sees patients of all ages for checkups, vaccines and same-day visits.' },
  { id: 'banerjee', name: 'Dr. Tapan Banerjee', short: 'Dr. Banerjee', creds: 'MD, pediatrics', care: 'Pediatrics', clinic: 'school', file: 'profile_blank-220', skin: '#a86d43', hair: '#17120f', cut: 1, bio: 'cares for babies, children and teenagers, and runs the asthma clinic for students.' },
  { id: 'whitcombe', name: 'Dr. Adaline Whitcombe', short: 'Dr. Whitcombe', creds: 'DDS, dentistry', care: 'Dental', clinic: 'fairground', skin: '#f3d3b8', hair: '#a5532a', cut: 2, bio: 'provides cleanings, fillings and urgent dental care, and is used to helping nervous patients.' },
  { id: 'tran', name: 'Dr. Huy Tran', short: 'Dr. Tran', creds: 'DDS, children’s dentistry', care: 'Dental', clinic: 'harbor', file: 'DSC_0441_(3)', skin: '#e2b48c', hair: '#191514', cut: 3, bio: 'is a children’s dentist who makes time for a tour of the chair before every first visit.' },
  { id: 'haddad', name: 'Rima Haddad', short: 'Rima Haddad', creds: 'LCSW, counselor', care: 'Counseling', clinic: 'orchard', skin: '#dba67c', hair: '#3b231a', cut: 0, bio: 'offers counseling for anxiety, grief and family stress, in person or by video.' },
  { id: 'beaumont', name: 'Curtis Beaumont', short: 'Curtis Beaumont', creds: 'PA-C, physician assistant', care: 'Family medicine', clinic: 'mill', skin: '#5d3823', hair: '#15100e', cut: 3, bio: 'sees walk-in patients and helps people manage high blood pressure.' },
]
const clinicOf = (p: Provider) => CLINICS.find(c => c.id === p.clinic)!
const TOWNS = [...new Set(CLINICS.map(c => c.town))]

/* Drawings, so the demo uses nobody's photo. */
const HAIR = [
  '<circle cx="100" cy="74" r="50"/>',
  '<path d="M61 84c-4-40 18-54 39-54s43 14 39 54c-5-18-14-25-39-25s-34 7-39 25z"/>',
  '<path d="M58 140V78c0-32 19-49 42-49s42 17 42 49v62h-20V84H78v56z"/>',
  '<path d="M63 76c0-28 16-43 37-43s37 15 37 43c-9-13-65-13-74 0z"/>',
]
const portrait = (p: Provider) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#e6dff0"/><g fill="${p.hair}">${p.cut === 0 || p.cut === 2 ? HAIR[p.cut] : ''}</g><path d="M30 200c2-38 32-52 70-52s68 14 70 52z" fill="#fff"/><path d="M84 122h32v32c-8 12-24 12-32 0z" fill="${p.skin}"/><ellipse cx="100" cy="92" rx="34" ry="42" fill="${p.skin}"/><path d="M66 82c4-28 18-34 34-34s30 6 34 34c-10-14-20-18-34-18s-24 4-34 18z" fill="${p.hair}"/><g fill="${p.hair}">${p.cut === 1 || p.cut === 3 ? HAIR[p.cut] : ''}</g><g fill="#201a26"><circle cx="87" cy="94" r="3.4"/><circle cx="113" cy="94" r="3.4"/></g><path d="M88 112c7 7 17 7 24 0" fill="none" stroke="#201a26" stroke-width="3" stroke-linecap="round"/><path d="M84 152l16 20 16-20" fill="none" stroke="#46265e" stroke-width="6"/></svg>`
const building = ({ paint: [wall, trim] }: Clinic, i: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><rect width="300" height="200" fill="#dce9f2"/><rect y="164" width="300" height="36" fill="#c9c3b6"/>${i % 2 ? `<path d="M40 74 150 26l110 48z" fill="${trim}"/>` : `<rect x="34" y="52" width="232" height="22" fill="${trim}"/>`}<rect x="44" y="74" width="212" height="92" fill="${wall}"/><g fill="#f7fbff" stroke="${trim}" stroke-width="5"><rect x="62" y="92" width="44" height="36"/><rect x="194" y="92" width="44" height="36"/><rect x="130" y="98" width="40" height="68"/></g><path d="M150 40v20m-10-10h20" stroke="#fff" stroke-width="6"/></svg>`

export const PAGES = ['index', 'providers', 'request', ...PROVIDERS.map(p => `provider-${p.id}`)]
const href = (page: string) => (page === 'index' ? './' : `${page}.html`)
const TITLES: Record<string, string> = { index: 'Find a clinic', providers: 'Our providers', request: 'Request an appointment', booking: 'Appointment form' }
const titleOf = (page: string) => TITLES[page] ?? PROVIDERS.find(p => `provider-${p.id}` === page)!.name

/** What to try on each page. The steps are the same in both versions, so the difference is the site. */
const TRY: Record<string, string[]> = {
  index: ['Press Tab a few times as soon as the page loads, then wait two seconds.', 'Open the menu with the keyboard, then keep pressing Tab.', 'Choose a town in the filter and see what tells you the list changed.'],
  providers: ['Turn on a screen reader and move through the photos.', 'List all the links on the page with your screen reader.', 'Try to read “Read bio” from arm’s length.'],
  request: ['Press Tab until you reach “Skip to content”, press Enter, then press Tab again.', 'Read the phone numbers from arm’s length.', 'Start an appointment request.'],
}
const demoBar = (v: Version, page: string) => {
  const other = page === 'booking' ? 'request' : page, steps = TRY[page]
  return `<aside class="demo-bar" aria-label="About this demo">
  <p><strong>Demo.</strong> Lanternwood and everyone in it are made up.</p>
  <ul class="switch">${VERSIONS.map(x => `<li><a href="../${x}/${x === v ? href(page) : href(other)}"${x === v ? ' aria-current="true"' : ''}>${x === 'before' ? 'Before' : 'After'}</a></li>`).join('')}</ul>
  <a href="../">Read the audit</a>
  ${steps ? `<details><summary>What to try on this page</summary><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol></details>` : ''}
</aside>`
}

const MENU: [string, [string, string][]][] = [
  ['Find care', [['Find a clinic', './'], ['Our providers', 'providers.html']]],
  ['Appointments', [['Request an appointment', 'request.html']]],
  ['About this demo', [['The audit', '../'], ['The patient portal', '../../']]],
]
const sections = (fix: boolean) => MENU.map(([name, links], i) => `<details><summary${fix || !i ? '' : ' tabindex="-1"'}>${name}</summary><ul>${links.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></details>`).join('\n    ')
const bars = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>'
const cross = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>'

/* 1. The flu banner. Before, before.js adds it after two seconds and gives it the keyboard. After, it's a plain strip in the page. */
const banner = `<section class="banner" aria-label="Notice"><p>Flu shots are free at every clinic. <a href="request.html">Request a flu shot</a></p><button type="button" class="icon" data-close-banner aria-label="Close notice">${cross}</button></section>`

/* 5 and 6. The menu. Before: a link that opens a nameless panel. After: a button and a named dialog, which the browser keeps the keyboard inside and shows above everything. */
const header = (fix: boolean) => `<header class="head">
  <a class="brand" href="./">Lanternwood <span>Community Clinics</span></a>
  <nav aria-label="Main"><a href="./">Clinics</a> <a href="providers.html">Providers</a> <a class="cta" href="request.html">Request an appointment</a></nav>
  ${fix ? `<button type="button" class="menu-button" aria-haspopup="dialog" aria-expanded="false" data-menu>${bars}Menu</button>` : `<a class="menu-button" href="#menu" aria-label="menu toggle" data-menu>${bars}</a>`}
</header>
${fix ? `<dialog id="menu" class="menu" aria-labelledby="menu-h">
  <div class="menu-top"><h2 id="menu-h">Menu</h2><button type="button" class="icon" data-close-menu aria-label="Close menu">${cross}</button></div>` : `<div id="menu" class="menu" role="dialog" aria-modal="true" hidden>
  <div class="menu-top"><a href="#" class="icon" data-close-menu aria-label="Close">${cross}</a></div>`}
    ${sections(fix)}
${fix ? '</dialog>' : '</div>'}`

const NEWS: [string, string, string, string][] = [
  ['Evening visits at Harbor Road', 'Harbor Road Clinic is now open until 7 pm.', 'See the clinic’s hours', '#harbor'],
  ['New children’s dentist', 'Dr. Tran is seeing new patients.', 'Meet Dr. Tran', 'provider-tran.html'],
  ['Need a ride?', 'Call your clinic and ask about free rides to your visit.', 'Find your clinic’s number', '#clinics'],
]
/* 8. Before: slides that move by themselves, with dots too small to tap (part of 12). After: all three, standing still. */
const news = (fix: boolean) => fix
  ? `<section class="news" aria-labelledby="news-h"><h2 id="news-h">News from our clinics</h2><ul>${NEWS.map(([h, t, l, to]) => `<li><h3>${h}</h3><p>${t}</p><a href="${to}">${l}</a></li>`).join('')}</ul></section>`
  : `<div class="slides" data-slides>${NEWS.map(([h, t, l, to], i) => `<div class="slide"${i ? ' hidden' : ''}><h2>${h}</h2><p>${t}</p><a href="${to}">${l}</a></div>`).join('')}
  <div class="slide-nav"><button type="button" data-step="-1" aria-label="Previous slide">‹</button><span>${NEWS.map((_, i) => `<button type="button" class="dot" data-go="${i}" aria-label="Go to slide ${i + 1}"></button>`).join('')}</span><button type="button" data-step="1" aria-label="Next slide">›</button></div></div>`

/* 3 is in clinic.css. 4: photo descriptions. 9: icons with no description setting. 10: headings and the main area. 11: the filter's result message. */
const clinicsPage = (fix: boolean) => `<h1>Find a clinic</h1>
<p class="lead">Lanternwood has ${CLINICS.length} clinics in ${TOWNS.length} towns. Everyone is welcome, with or without insurance.</p>
${news(fix)}
<section id="clinics"${fix ? ' aria-labelledby="clinics-h"><h2 id="clinics-h">Our clinics</h2>' : '>'}
<p class="filter"><label for="town">Town</label> <select id="town"><option value="">All towns</option>${TOWNS.map(t => `<option>${t}</option>`).join('')}</select></p>
${fix ? `<p role="status" class="count" data-count>Showing all ${CLINICS.length} clinics</p>` : ''}
<ul class="clinics">${CLINICS.map(c => `<li id="${c.id}" data-town="${c.town}">
  <img src="../img/${c.id}.svg" alt="${fix ? '' : c.file ?? c.name}" width="300" height="200">
  <div>${fix ? `<h3>${c.name}</h3>` : `<p class="name">${c.name}</p>`}
  <p>${c.street}, ${c.town}</p><p>${c.hours}</p>
  <p class="buttons"><a class="btn" href="request.html?clinic=${c.id}">Request an appointment${fix ? `<span class="sr"> at ${c.name}</span>` : ''}</a> <a class="btn call" href="tel:${c.phone.replace(/\D/g, '')}">Call ${c.phone}</a></p></div></li>`).join('\n')}</ul></section>`

/* 7. Before: eight links that all say "Read bio", and names that aren't headings. */
const providersPage = (fix: boolean) => `<h1>Our providers</h1>
<p class="lead">Read about each provider, or request an appointment and we’ll match you with one.</p>
<ul class="people">${PROVIDERS.map(p => `<li>
  <img src="../img/${p.id}.svg" alt="${fix ? '' : p.file ?? p.name}" width="200" height="200">
  ${fix ? `<h2>${p.name}</h2>` : `<p class="name">${p.name}</p>`}
  <p class="creds">${p.creds}</p><p>${clinicOf(p).name}</p>
  <a class="bio" href="provider-${p.id}.html">${fix ? `Read ${p.short}’s bio` : 'Read bio'}</a></li>`).join('\n')}</ul>`

const providerPage = (fix: boolean, p: Provider) => `<p><a href="providers.html">All providers</a></p>
<div class="profile"><img src="../img/${p.id}.svg" alt="${fix ? '' : p.file ?? p.name}" width="200" height="200"><div>
<h1>${p.name}</h1><p class="creds">${p.creds}</p>
<p>${p.name} ${p.bio}</p>
<p>${p.short} works at ${clinicOf(p).name}, ${clinicOf(p).street}, ${clinicOf(p).town}.</p>
<p class="buttons"><a class="btn" href="request.html?clinic=${p.clinic}&amp;provider=${p.id}">Request an appointment${fix ? ` with ${p.short}` : ''}</a></p></div></div>`

const phoneIcon = (fix: boolean) => `<img src="../img/phone.svg"${fix ? ' alt=""' : ''} width="18" height="18">`
const callList = (fix: boolean) => `<ul class="calls">${CLINICS.slice(0, 3).map(c => `<li>${c.name}<br>${phoneIcon(fix)} <a class="phone" href="tel:${c.phone.replace(/\D/g, '')}">${c.phone}</a></li>`).join('')}</ul>`
const sideLinks = [['Find a clinic', './'], ['Our providers', 'providers.html'], ...PROVIDERS.map(p => [p.name, `provider-${p.id}.html`])]
const side = `<nav class="side" aria-label="Patients"><ul>${sideLinks.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join('')}</ul></nav>`

const requestPage = (fix: boolean) => fix ? `<h1>Request an appointment</h1>
<p class="lead">Tell us what you need, and we’ll contact you to choose a time. If this is an emergency, call 911.</p>
<div class="request"><div>
<form method="dialog" novalidate data-form>
  <div class="errors" role="alert" tabindex="-1" data-errors hidden></div>
  <p class="hint">Fields are required unless they say optional.</p>
  <fieldset><legend>Have you been to Lanternwood before?</legend>
    <label><input type="radio" name="been" value="No" id="been"> No, I’m a new patient</label>
    <label><input type="radio" name="been" value="Yes"> Yes</label></fieldset>
  <p><label for="clinic">Clinic</label><select id="clinic" name="clinic"><option value="">Choose a clinic</option>${CLINICS.map(c => `<option value="${c.id}">${c.name}, ${c.town}</option>`).join('')}</select></p>
  <p><label for="provider">Provider (optional)</label><select id="provider" name="provider"><option value="">No preference</option>${PROVIDERS.map(p => `<option value="${p.id}">${p.name}, ${p.care.toLowerCase()}</option>`).join('')}</select></p>
  <p><label for="reason">What do you need help with?</label><textarea id="reason" name="reason" rows="3"></textarea></p>
  <p><label for="name">Your name</label><input id="name" name="name" autocomplete="name"></p>
  <p><label for="contact">Phone number or email address</label><input id="contact" name="contact" aria-describedby="contact-h"><span class="hint" id="contact-h">We’ll use this to arrange a time. Example: 555-555-0100</span></p>
  <p><label for="needs">Anything we should prepare? (optional)</label><input id="needs" name="needs" aria-describedby="needs-h"><span class="hint" id="needs-h">Such as an interpreter, a relay call or step-free access</span></p>
  <p><button class="btn" type="submit">Send request</button></p>
  <p class="hint">Simulated. Nothing you type is sent or saved, so please use made-up details.</p>
</form>
<section class="done" data-done hidden><h2 tabindex="-1">Request received</h2><p data-summary></p><p>Simulated. Nothing was sent, and no one will contact you.</p><p><a href="./">Back to our clinics</a></p></section>
</div>
<section aria-labelledby="call-h"><h2 id="call-h">Rather call?</h2>${callList(true)}</section></div>` : `<div class="request old">${side}<div><h1>Request an appointment</h1>
<div class="cards">
<div><h3>New patient</h3><p>I’m new to Lanternwood and need an appointment.</p><a class="btn strong" href="booking.html" target="_blank">Request a new patient appointment</a></div>
<div><h3>Existing patient</h3><p>I’m already a patient and need to see my provider.</p><a class="btn strong" href="booking.html" target="_blank">Request an appointment</a></div>
<div><h3>Something else</h3><p>I have a question about my care.</p>${callList(false)}</div>
</div></div></div>`

const bookingPage = `<h1>The demo stops here</h1>
<p class="lead">On the real site, the button opened another company’s form in a new tab, with no warning. That form wasn’t part of the audit, so it isn’t copied here.</p>
<p><a href="../after/request.html">See the appointment form in the After version</a></p>`

const body = (fix: boolean, page: string) => page === 'index' ? clinicsPage(fix) : page === 'providers' ? providersPage(fix) : page === 'request' ? requestPage(fix) : page === 'booking' ? bookingPage : providerPage(fix, PROVIDERS.find(p => `provider-${p.id}` === page)!)

export function render(v: Version, page: string): string {
  const fix = v === 'after'
  // 2. Before, "Skip to content" points at something that exists only on the first page.
  const area = page === 'index' || fix ? ' id="content"' : ''
  const content = fix ? `<main${area} tabindex="-1" class="wrap">\n${body(fix, page)}\n</main>` : `<div${area} class="wrap">\n${body(fix, page)}\n</div>`
  return `<!DOCTYPE html>
<html lang="en" class="${v}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${titleOf(page)} - Lanternwood Community Clinics (${v} demo)</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400..800&display=swap" rel="stylesheet">
<link href="../clinic.css" rel="stylesheet">
<script src="../${v}.js"></script>
</head>
<body>
<a class="skip" href="#content">Skip to content</a>
${demoBar(v, page)}
<div class="site">
${fix ? banner : ''}
${header(fix)}
${content}
<footer class="foot"><p>Lanternwood Community Clinics is a made-up clinic, built to show an accessibility audit.</p></footer>
</div>
</body>
</html>
`
}

/** Every generated file, by its path under audit/. */
export function files(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const v of VERSIONS) for (const p of [...PAGES, ...(v === 'before' ? ['booking'] : [])]) out[`${v}/${p}.html`] = render(v, p)
  CLINICS.forEach((c, i) => { out[`img/${c.id}.svg`] = building(c, i) })
  for (const p of PROVIDERS) out[`img/${p.id}.svg`] = portrait(p)
  out['img/phone.svg'] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M6 3h4l2 5-2.5 1.5a12 12 0 0 0 5 5L16 12l5 2v4a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z" fill="#46265e"/></svg>'
  return out
}

/** Changes whenever either version does. The saved results carry it, so a test can tell when they're out of date. */
export const fingerprint = () => {
  const h = createHash('sha256')
  for (const [k, v] of Object.entries(files())) h.update(k + v)
  for (const f of ['clinic.css', 'before.js', 'after.js']) h.update(readFileSync(`public/audit/${f}`))
  return h.digest('hex').slice(0, 16)
}

export interface Result { label: string; before: string; after: string }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
export const resultsHtml = (r: { date: string; rows: Result[] }) => `<table>
<caption>Both versions, tested the same way in Chromium on ${r.date}</caption>
<thead><tr><th scope="col">Check</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
<tbody>${r.rows.map(x => `<tr><th scope="row">${esc(x.label)}</th><td>${esc(x.before)}</td><td>${esc(x.after)}</td></tr>`).join('')}</tbody></table>`

export const auditPlugin = (csp?: string): Plugin => ({
  name: 'audit-demo',
  transformIndexHtml: html => html.includes('<!--results-->') ? html.replace('<!--results-->', resultsHtml(JSON.parse(readFileSync('audit/results.json', 'utf8')))) : html,
  generateBundle() {
    for (const [name, text] of Object.entries(files())) this.emitFile({ type: 'asset', fileName: `audit/${name}`, source: csp ? text.replace('<meta charset="UTF-8">', `<meta charset="UTF-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`) : text })
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const path = (req.url ?? '').split('?')[0].replace(/^\/audit\//, '').replace(/\/$/, '/index.html'), text = files()[path]
      if (!text || !req.url!.startsWith('/audit/')) return next()
      res.setHeader('Content-Type', path.endsWith('.svg') ? 'image/svg+xml' : 'text/html')
      res.end(text)
    })
  },
})
