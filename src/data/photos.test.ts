import { describe, it, expect } from 'vitest'
import { photos, sprite, cropOf } from './photos'

describe('photo sprite', () => {
  it('gives every record its own cell inside the grid', () => {
    const cells = Object.values(photos).map(p => p.cell)
    expect(new Set(cells).size).toBe(cells.length)
    expect(cells.every(c => c >= 0 && c < sprite.columns * sprite.rows)).toBe(true)
  })
  it("keeps each photo's strip inside its own cell, clear of the white lines", () => {
    const cellW = (sprite.width - sprite.gutter * (sprite.columns - 1)) / sprite.columns
    const cellH = (sprite.height - sprite.gutter * (sprite.rows - 1)) / sprite.rows
    for (const p of Object.values(photos)) {
      const { x, y, stripWidth, side } = cropOf(p)
      expect(side).toBeGreaterThanOrEqual(stripWidth)
      const cx = (p.cell % sprite.columns) * (cellW + sprite.gutter)
      const cy = Math.floor(p.cell / sprite.columns) * (cellH + sprite.gutter)
      expect(x).toBeGreaterThanOrEqual(cx)
      expect(y).toBeGreaterThanOrEqual(cy)
      expect(x + stripWidth).toBeLessThanOrEqual(cx + cellW)
      expect(y + side).toBeLessThanOrEqual(cy + cellH)
    }
  })
})
