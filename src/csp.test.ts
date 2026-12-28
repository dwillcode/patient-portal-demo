import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

it('index.html has no inline styles or scripts, which the Content Security Policy blocks', () => {
  const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8')
  expect(html).not.toMatch(/\sstyle\s*=|<style|\son\w+\s*=/i)
  expect(html).not.toMatch(/<script(?![^>]*\ssrc=)/i)
})
