/**
 * WCAG 1.4.3 / 1.4.11 contrast, worked out from the colour tokens in
 * styles.css for both light and dark themes. Text pairs need 4.5:1, focus
 * rings and form-control borders need 3:1.
 */
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const css = readFileSync(fileURLToPath(new URL('./styles.css', import.meta.url)), 'utf8')

function tokens(theme: 0 | 1): Record<string, string> {
  const out: Record<string, string> = {}
  for (const m of css.matchAll(/--([a-z0-9-]+):\s*(light-dark\((#[0-9a-f]{3,6}),\s*(#[0-9a-f]{3,6})\)|#[0-9a-f]{3,6})/gi)) {
    out[m[1]] = m[3] ? (theme ? m[4] : m[3]) : m[2]
  }
  return out
}

function lum(hex: string) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? [...h].map(c => c + c).join('') : h
  const [r, g, b] = [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const ratio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// [foreground, background, minimum]; '#fff' etc. are literal colours used in the CSS.
const TEXT: [string, string][] = [
  ['ink', 'bg'], ['ink', 'panel'], ['ink', 'soft'], ['muted', 'bg'], ['muted', 'panel'], ['muted', 'soft'],
  ['teal', 'bg'], ['teal', 'panel'], ['teal', 'soft'], ['on-teal', 'teal'],
  ['good', 'good-bg'], ['warn', 'warn-bg'], ['bad', 'bad-bg'], ['info', 'info-bg'],
  ['accent-ink', 'panel'], ['#ffffff', 'accent-bg'], ['#ffffff', 'deep'], ['#ffffff', 'danger-bg'],
  ['#d6ebe8', 'deep'], ['#9fd6d0', 'deep'], ['#cfe5e2', 'deep'], ['#d6ebe8', 'deep2'], ['deep', '#e8f4f2'],
]
const NON_TEXT: [string, string][] = [
  ['accent', 'bg'], ['accent', 'panel'], ['accent', 'deep'], ['field', 'bg'], ['field', 'panel'],
]

describe('colour contrast from the design tokens', () => {
  for (const theme of [0, 1] as const) {
    const t = tokens(theme)
    const c = (k: string) => (k.startsWith('#') ? k : t[k])
    const name = theme ? 'dark' : 'light'
    it(`${name} theme: text is at least 4.5:1`, () => {
      for (const [f, b] of TEXT) {
        expect(c(f), `${f} missing`).toBeTruthy()
        expect(ratio(c(f), c(b)), `${f} on ${b} (${name})`).toBeGreaterThanOrEqual(4.5)
      }
    })
    it(`${name} theme: focus rings and field borders are at least 3:1`, () => {
      for (const [f, b] of NON_TEXT) expect(ratio(c(f), c(b)), `${f} on ${b} (${name})`).toBeGreaterThanOrEqual(3)
    })
  }
})
