/**
 * Numbers for the page about my work (/work/), taken from the test run just before the
 * build. GitHub does both for every release, so the page never states an old
 * number, and it links to the run. No visitor's browser asks GitHub anything.
 * Locally there's no saved run unless you use `CHECKS=1 npm test`, and then
 * the page leaves the list out.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import type { Plugin } from 'vite'

/** CHECKS can be a name, so parts of the tests run side by side each save their own file. */
export const RUN = `.checks/tests-${process.env.CHECKS ?? 'all'}.json`, SCANS = '.checks/scans'
/** Save results on GitHub, or when asked. */
export const saving = Boolean(process.env.GITHUB_ACTIONS || process.env.CHECKS)

export interface Checks { tests: number; scans: number; packages: string[]; date: Date; runUrl?: string }

export function readChecks(env: Record<string, string | undefined> = process.env): Checks | undefined {
  const runs = (existsSync('.checks') ? readdirSync('.checks') : []).filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(readFileSync(`.checks/${f}`, 'utf8')) as { success: boolean; numPassedTests: number; numTotalTests: number; startTime: number })
  if (!runs.length || runs.some(r => !r.success || r.numPassedTests !== r.numTotalTests)) return
  return {
    tests: runs.reduce((n, r) => n + r.numPassedTests, 0),
    scans: existsSync(SCANS) ? readdirSync(SCANS).reduce((n, f) => n + Number(readFileSync(`${SCANS}/${f}`, 'utf8')), 0) : 0,
    packages: Object.keys((JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies: Record<string, string> }).dependencies),
    date: new Date(Math.max(...runs.map(r => r.startTime))),
    runUrl: env.GITHUB_RUN_ID && `https://github.com/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`,
  }
}

const n = (v: number) => v.toLocaleString('en-US')
export const checksHtml = (c: Checks) => `<div class="checks">
    <p class="lead">These numbers come from the last release, on ${c.date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'America/New_York' })}. They update every time the site is published.</p>
    <ul>
      <li><strong>${n(c.tests)}</strong> <span>automated tests passed, with none failing or skipped</span></li>
      <li><strong>${n(c.scans)}</strong> <span>automated accessibility scans run on this site's screens, for every account, in English and Spanish</span></li>
      <li><strong>${n(c.packages.length)}</strong> <span>outside code packages sent to patients' browsers (${c.packages.join(' and ')}), so there's less to patch and review</span></li>
    </ul>
    ${c.runUrl ? `<p><a href="${c.runUrl}">See this test run on GitHub</a>, or <a href="https://github.com/dwillcode/patient-portal-demo">read the code</a>.</p>` : '<p><a href="https://github.com/dwillcode/patient-portal-demo">Read the code on GitHub</a>.</p>'}
  </div>`

export const checksPlugin = (): Plugin => ({
  name: 'checks',
  transformIndexHtml: html => {
    if (!html.includes('<!--checks-->')) return html
    const c = readChecks()
    // A release must have its numbers. Tests also build the site, before the run is saved.
    if (!c && process.env.GITHUB_ACTIONS && !process.env.VITEST) throw new Error('No passing test run was saved, so the work page has no numbers. Run npm test first.')
    return html.replace('<!--checks-->', c ? checksHtml(c) : '')
  },
})
