/** Counts the axe-core scans each test file runs, for the features page. Used only when results are saved (see checks.ts). */
import axe from 'axe-core'
import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { afterAll } from 'vitest'

let scans = 0
const run = axe.run
axe.run = ((...args: unknown[]) => { scans++; return (run as (...a: unknown[]) => unknown).apply(axe, args) }) as typeof axe.run
afterAll(() => {
  if (!scans) return
  mkdirSync('.checks/scans', { recursive: true })
  writeFileSync(`.checks/scans/${randomUUID()}`, String(scans))
})
