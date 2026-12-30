import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

it.each(['../index.html', '../admin/index.html', '../features/index.html'])('%s has no inline styles or scripts, which the Content Security Policy blocks', file => {
  const html = readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8')
  expect(html).not.toMatch(/\sstyle\s*=|<style|\son\w+\s*=/i)
  expect(html).not.toMatch(/<script(?![^>]*\ssrc=)/i)
})
