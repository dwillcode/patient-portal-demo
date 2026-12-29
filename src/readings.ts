/**
 * Home readings: the made-up devices, the checks on typed numbers, and which
 * numbers show the 911 notice.
 *
 * DEMO LIMITS for adults, drafted for this demo and not reviewed by
 * clinicians. A reading is either dangerous or just saved. The page never says
 * a number is fine: only the care team knows someone's target.
 */
import { DEMO_NOW } from './lib'

export type Device = 'bp' | 'glucose'
export interface Reading { id: string; device: Device; at: string; /** Top number, or blood sugar. */ a: number; /** Bottom number. */ b?: number; typed?: boolean }

/** Who has which device. Children's limits differ, so no child has one here. */
export const DEVICES: Record<string, Device[]> = { jordan: ['bp', 'glucose'], marcus: ['bp'], evelyn: ['bp'], alicia: ['bp'] }

export const startingReadings: Record<string, Reading[]> = {
  jordan: [
    { id: 'hr1', device: 'bp', at: '2026-12-16T07:40', a: 131, b: 82 }, { id: 'hr2', device: 'glucose', at: '2026-12-16T07:30', a: 118 },
    { id: 'hr3', device: 'bp', at: '2026-12-13T07:50', a: 128, b: 80 }, { id: 'hr4', device: 'glucose', at: '2026-12-13T07:35', a: 124 },
  ],
  evelyn: [{ id: 'hr5', device: 'bp', at: '2026-12-15T09:10', a: 141, b: 82 }, { id: 'hr6', device: 'bp', at: '2026-12-11T09:05', a: 137, b: 80 }],
}

/** What each device sends in the demo, and one dangerous reading to show the notice. */
export const SAMPLES: Record<Device, { usual: { a: number; b?: number }[]; danger: { a: number; b?: number } }> = {
  bp: { usual: [{ a: 129, b: 81 }, { a: 133, b: 79 }], danger: { a: 188, b: 122 } },
  glucose: { usual: [{ a: 121 }, { a: 115 }], danger: { a: 48 } },
}

export type Danger = 'bpHigh' | 'bpLow' | 'sugarHigh' | 'sugarLow'
export function danger(r: Pick<Reading, 'device' | 'a' | 'b'>): Danger | null {
  if (r.device === 'glucose') return r.a < 54 ? 'sugarLow' : r.a >= 300 ? 'sugarHigh' : null
  const low = r.b ?? 0
  return r.a >= 180 || low >= 120 ? 'bpHigh' : r.a < 80 || low < 50 ? 'bpLow' : null
}

const whole = (s: string) => (/^\d{1,3}$/.test(s.trim()) ? Number(s) : NaN)
/** Numbers a person could really have, so a slip of the finger is caught. Null if they can't be right. */
export function parseReading(device: Device, a: string, b: string): { a: number; b?: number } | null {
  const x = whole(a), y = whole(b)
  if (device === 'glucose') return x >= 10 && x <= 700 ? { a: x } : null
  return x >= 50 && x <= 300 && y >= 20 && y <= 200 && x > y ? { a: x, b: y } : null
}
export const newReading = (device: Device, v: { a: number; b?: number }, n: number, typed = false): Reading =>
  ({ id: `hr-${Date.now()}-${n}`, device, at: new Date(DEMO_NOW.getTime() + n * 60_000).toISOString(), ...v, typed })
