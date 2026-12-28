/**
 * Profile photos: the picture a clinic takes at a patient's first
 * (new-patient) visit.
 *
 * In this demo all eight photos live in ONE image, a "sprite" grid of
 * AI-generated pictures of people who don't exist, at public/faces/patients.jpg.
 * Each record shows its own cell, cropped to a square, with CSS
 * background-position. To change the faces, replace that one file with a new
 * grid in the same layout, or update `sprite` below to match the new grid.
 * Nothing else needs to change. See "Changing the profile photos" in the README.
 */

/** Everything about a sprite's layout, in the sprite's own pixels. */
export const sprite = {
  /** File in public/faces. */
  file: 'patients.jpg',
  /** Size of the whole image. */
  width: 1024,
  height: 1024,
  /** Grid of cells, read left to right, then top to bottom. */
  columns: 4,
  rows: 2,
  /** Width of the white lines between cells. */
  gutter: 7,
  /** Pixels trimmed off each side of a cell so no white line shows at the edge. */
  inset: 4,
  /**
   * Where the middle of the face sits, as a fraction of the cell's height
   * (0 = top, 1 = bottom). The photo is centred on this point.
   */
  focusY: 0.4,
  /**
   * How far to zoom out. The cells are tall and narrow, so a square as wide
   * as the cell crops the face tightly. At 1.3 the square is 30% taller than
   * the cell is wide, and the sides are filled with `background`.
   */
  zoom: 1.3,
  /** Share of the cell's width, on each side, that fades into `background`. */
  feather: 0.1,
  /** Colour of the studio backdrop in the photos, used to fill the sides. */
  background: '#c6c8ca',
}

/** The providers' photos: one row of three, at public/faces/providers.jpg. */
export const providerSprite: typeof sprite = {
  file: 'providers.jpg', width: 1200, height: 1200, columns: 3, rows: 1,
  gutter: 7, inset: 4, focusY: 0.34, zoom: 1.35, feather: 0.1, background: '#b6b9bf',
}

export interface Photo {
  /** Cell in the sprite, counting from 0 at top left, left to right. */
  cell: number
  /** Date of the new-patient visit when the photo was taken (patients only). */
  takenOn: string
  /** Optional fine-tuning of focusY for this one face. */
  focusY?: number
}

export const photos: Record<string, Photo> = {
  jordan: { cell: 0, takenOn: '2023-01-19' },
  marcus: { cell: 1, takenOn: '2019-06-04' },
  evelyn: { cell: 2, takenOn: '2019-03-02' },
  alicia: { cell: 3, takenOn: '2016-08-30' },
  sofia: { cell: 4, takenOn: '2017-06-10' },
  mateo: { cell: 5, takenOn: '2020-09-19' },
  lucas: { cell: 6, takenOn: '2011-05-05' },
  'sofia-c': { cell: 7, takenOn: '2025-11-14' },
}

export const providerPhotos: Record<string, Omit<Photo, 'takenOn'>> = {
  okafor: { cell: 0 },
  park: { cell: 1 },
  shah: { cell: 2 },
}

/**
 * The part of the sprite a photo shows, in sprite pixels: a strip `stripWidth`
 * wide (the cell, less the inset) and `side` tall, starting at x, y. On the
 * page the strip is centred in a square `side` wide.
 */
export function cropOf(p: Omit<Photo, 'takenOn'>, s = sprite) {
  const cellW = (s.width - s.gutter * (s.columns - 1)) / s.columns
  const cellH = (s.height - s.gutter * (s.rows - 1)) / s.rows
  const col = p.cell % s.columns
  const row = Math.floor(p.cell / s.columns)
  const cellX = col * (cellW + s.gutter)
  const cellY = row * (cellH + s.gutter)
  const stripWidth = cellW - 2 * s.inset
  const side = Math.min(stripWidth * Math.max(1, s.zoom), cellH - 2 * s.inset)
  const x = cellX + s.inset
  const focus = cellY + cellH * (p.focusY ?? s.focusY)
  const y = Math.min(Math.max(focus - side / 2, cellY + s.inset), cellY + cellH - s.inset - side)
  return { x, y, stripWidth, side }
}
