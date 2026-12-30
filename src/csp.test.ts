import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { files } from '../audit/pages'

it.each(['../index.html', '../admin/index.html', '../work/index.html', '../features/index.html', '../audit/index.html'])('%s has no inline styles or scripts, which the Content Security Policy blocks', file => {
  allowed(readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8'))
})
it('has none in the audit demo’s clinic pages either', () => {
  for (const [name, html] of Object.entries(files())) if (name.endsWith('.html')) allowed(html)
})
const allowed = (html: string) => {
  expect(html).not.toMatch(/\sstyle\s*=|<style|\son\w+\s*=/i)
  expect(html).not.toMatch(/<script(?![^>]*\ssrc=)/i)
}
