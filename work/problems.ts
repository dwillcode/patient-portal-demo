/**
 * The problems on the work page. This one list drives the words, the clips,
 * the "Try it yourself" links and the links to the tests. Add to it in the
 * same pull request as the feature. `shows` lists the files that draw what a
 * clip shows, besides the header and menu: when one changes, a test asks for that clip to be recorded again.
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { STOPS, type StopId } from '../src/guide/stops.ts'
import { TRIES, type TryId } from '../src/tries.ts'

export interface Problem {
  id: TryId; title: string; patients: string; teams: string; built: string
  source?: { text: string; name: string; href: string }
  clip: string; test: string; shows: string[]
}
export const PROBLEMS: Problem[] = [
  {
    id: 'access', title: 'Some patients can’t use the portal at all',
    patients: 'Small text, faint colors and mouse-only controls shut out people with low vision, limited movement or a screen reader.',
    teams: 'Clinics that take federal health funding must meet the WCAG 2.1 AA accessibility standard. Those with 15 or more employees have until May 11, 2027. Smaller ones have until May 10, 2028.',
    source: { text: 'The dates are from the', name: 'Federal Register, May 2026', href: 'https://www.federalregister.gov/documents/2026/05/11/2026-09266/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web' },
    built: 'Text grows to twice its size with nothing cut off. Patients can change the contrast, spacing and motion. Everything works from a keyboard, in English and Spanish.',
    clip: 'Changing the text size, contrast and language', test: 'src/a11y.test.tsx', shows: ['src/views/Settings.tsx'],
  },
  {
    id: 'next', title: 'It’s hard to see what needs doing',
    patients: 'Results, bills and messages sit on separate pages. People hunt for what’s new, and caregivers have to do it for more than one person.',
    teams: 'A patient who can’t find something is likely to call, and someone at the clinic has to answer.',
    built: 'Home opens with one thing to do first. Each person in your care has one numbered list, with the most pressing item at the top, and every item goes straight to its page.',
    clip: 'A caregiver’s list for his mother, from Home to a new result', test: 'src/home.test.tsx', shows: ['src/views/Home.tsx', 'src/components/FamilySnapshot.tsx', 'src/components/Todo.tsx'],
  },
  {
    id: 'result', title: 'Results arrive with no explanation',
    patients: 'In one survey, about 96% of patients wanted their results right away, even before their doctor had looked. Some felt more worried afterward, more often when a result wasn’t normal.',
    source: { text: 'The survey is in', name: 'JAMA Network Open, 2023', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10028486/' },
    teams: 'Questions that a clear note could settle come back as messages for clinical staff.',
    built: 'Each result has a plain-language note beside it. Patients book the follow-up from the same page, and it stays on their list until the visit is done.',
    clip: 'Reading a result, then booking a follow-up', test: 'src/follow-ups.test.tsx', shows: ['src/views/Results.tsx', 'src/views/Appointments.tsx'],
  },
  {
    id: 'family', title: 'Families share one password',
    patients: 'Without a good way to add a parent, people pass the password around. A study of three children’s hospitals estimated that guardians had used about 64% of the teen accounts that sent messages.',
    source: { text: 'The study is in', name: 'JAMA Network Open, 2021', href: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8446820/' },
    teams: 'With a shared password, the access log can’t say who really opened the record.',
    built: 'Everyone has their own sign-in and sees only what they should, including parents who live apart. Each visit, message and payment names the person behind it.',
    clip: 'Alicia books a visit for her daughter, and the girl’s father sees who booked it', test: 'src/parents.test.tsx', shows: ['src/views/Appointments.tsx', 'src/components/WhoCanOpen.tsx'],
  },
  {
    id: 'helper', title: 'AI gets added before it’s safe',
    patients: 'Someone may describe chest pain to a chat box, then wait for an answer.',
    teams: 'If a chat feature gives bad medical advice, the clinic has to answer for it.',
    built: 'Urgent words are checked before the AI sees anything. The helper stops and shows 911. Otherwise it can only choose from set answers. The AI here is simulated, but the safety checks are working code.',
    clip: 'The helper stops at “I have chest pain”', test: 'src/helper.test.tsx', shows: ['src/views/Helper.tsx', 'src/assistant/guard.ts', 'src/components/UrgentNotice.tsx'],
  },
]

/** What a clip was recorded from. Saved with it, so a test can tell when it's out of date. */
export const stamp = (p: Problem) => {
  const h = createHash('sha256').update(JSON.stringify(TRIES[p.id].steps.en))
  for (const f of ['work/clips.mjs', 'src/App.tsx', ...p.shows]) h.update(readFileSync(f))
  return h.digest('hex').slice(0, 12)
}
export interface Clips { [id: string]: { stamp: string; seconds: number } }
export const readClips = (): Clips => existsSync('work/clips.json') ? JSON.parse(readFileSync('work/clips.json', 'utf8')) : {}

/** The files that draw what each popup's clip shows. */
const DRAWS: Record<StopId, string[]> = {
  home: ['views/Home'], results: ['views/Results'], prep: ['views/VisitPrep', 'components/UrgentNotice'], messages: ['views/Messages'], settings: ['views/Settings'], log: ['views/Security'],
  terms: ['views/Medications', 'components/Terms'], chart: ['components/TrendTable'], needs: ['views/Choices'], captions: ['views/VideoVisit'], way: ['views/Glossary', 'components/Jump'], sharing: ['views/Choices'],
  take: ['views/TakeRecord'], billing: ['views/PayBill'], family: ['components/FamilySnapshot'], accounts: ['views/SignIn'],
}
/** The same for the clip in a tour popup: what it says to try, how it's filmed, and the page it shows. */
export const stopStamp = (id: StopId) => {
  const h = createHash('sha256').update(STOPS[id].say.en.try + STOPS[id].say.es.try)
  for (const f of ['work/stop-clips.mjs', ...DRAWS[id].map(n => `src/${n}.tsx`)]) h.update(readFileSync(f))
  return h.digest('hex').slice(0, 12)
}
export const readStopClips = (): Record<string, string> => existsSync('work/stops.json') ? JSON.parse(readFileSync('work/stops.json', 'utf8')) : {}

const REPO = 'https://github.com/dwillcode/patient-portal-demo/blob/main/'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
export const tryHref = (id: TryId) => `../?try=${id}${TRIES[id].hash}`
export const problemsHtml = (clips: Clips) => PROBLEMS.map(p => {
  const t = TRIES[p.id], c = clips[p.id], v = c ? `?v=${c.stamp}` : ''
  return `<article class="problem" id="${p.id}" aria-labelledby="${p.id}-h">
  <h3 id="${p.id}-h">${esc(p.title)}</h3>
  <dl class="sides"><div><dt>For patients</dt><dd>${esc(p.patients)}</dd></div><div><dt>For your team</dt><dd>${esc(p.teams)}</dd></div></dl>
  ${p.source ? `<p class="source">${esc(p.source.text)} <a href="${p.source.href}">${esc(p.source.name)}</a>.</p>` : ''}
  <div class="show">
    <div class="words">
      <h4>What I built</h4>
      <p>${esc(p.built)}</p>
      <p><a class="button" href="${esc(tryHref(p.id))}">Try it yourself<span class="sr">: ${esc(t.title.en)}</span></a></p>
      <p class="fine">You’ll sign in as a made-up patient, and the steps stay on screen. <a href="${REPO}${p.test}">See the tests<span class="sr"> for ${esc(t.title.en)}</span></a></p>
    </div>
    <figure>
      <video controls preload="none" playsinline width="1280" height="800" poster="./clips/${p.id}.webp${v}" aria-label="${esc(p.clip)}"><source src="./clips/${p.id}.mp4${v}" type="video/mp4"><track kind="captions" srclang="en" label="English" src="./clips/${p.id}.vtt${v}" default></video>
      <figcaption>${esc(p.clip)}.${c ? ` ${c.seconds} seconds, no sound.` : ''}
        <details><summary>Read the steps<span class="sr"> in this clip</span></summary><ol>${t.steps.en.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details></figcaption>
    </figure>
  </div>
</article>`
}).join('\n')

/** Results from the audit demo, in the words of its own table. */
export const auditHtml = (rows: { label: string; before: string; after: string }[]) => `<table>
<caption class="sr">Four checks on the clinic’s site, before and after</caption>
<thead><tr><th scope="col">Check</th><th scope="col">Before</th><th scope="col">After</th></tr></thead>
<tbody>${rows.slice(0, 4).map(r => `<tr><th scope="row">${esc(r.label)}</th><td>${esc(r.before)}</td><td>${esc(r.after)}</td></tr>`).join('')}</tbody></table>`

export const fill = (html: string) => html.replace('<!--problems-->', () => problemsHtml(readClips())).replace('<!--audit-->', () => auditHtml(JSON.parse(readFileSync('audit/results.json', 'utf8')).rows))
export const workPlugin = (): Plugin => ({ name: 'work-page', transformIndexHtml: fill })
