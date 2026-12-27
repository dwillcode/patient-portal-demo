import { photos } from '../data/photos'
import { records } from '../data/households'
import { fmtDate } from '../lib'

const HAIR: Record<string, string> = {
  short: 'M26 40c0-14 10-22 24-22s24 8 24 22c-4-6-12-9-24-9s-20 3-24 9z',
  buzz: 'M28 38c1-12 10-18 22-18s21 6 22 18c-5-4-13-6-22-6s-17 2-22 6z',
  long: 'M24 44c0-16 11-26 26-26s26 10 26 26v26c-4 0-6-3-6-8V44c-5-6-12-9-20-9s-15 3-20 9v18c0 5-2 8-6 8z',
  curly: 'M24 42c-4-10 4-20 12-20 3-5 9-6 14-4 5-2 11-1 14 4 8 0 16 10 12 20-3-5-9-7-14-7-4-3-8-4-12-4s-8 1-12 4c-5 0-11 2-14 7z',
  bun: 'M27 42c0-14 10-22 23-22s23 8 23 22c-4-6-12-9-23-9s-19 3-23 9zM42 16a8 8 0 1 0 16 0 8 8 0 0 0-16 0z',
  pigtails: 'M26 42c0-14 10-22 24-22s24 8 24 22c-4-6-12-9-24-9s-20 3-24 9zM14 46a8 9 0 1 0 14 0 8 9 0 0 0-14 0zM72 46a8 9 0 1 0 14 0 8 9 0 0 0-14 0z',
}

/**
 * A record's photo. Next to the person's name it's decorative (the name says
 * who it is); on its own it carries alt text that names the person and the visit.
 */
export function Avatar({ recordId, size = 40, decorative = false }: { recordId: string; size?: number; decorative?: boolean }) {
  const p = photos[recordId]
  const name = records[recordId]?.patient.name ?? 'Patient'
  const label = `Photo of ${name}, taken at the new-patient visit on ${p ? fmtDate(p.takenOn) : 'file'}. Illustrated stand-in for this demo.`
  const a11y = decorative ? { 'aria-hidden': true as const } : { role: 'img', 'aria-label': label }
  if (!p) return <span className="avatar" style={{ width: size, height: size }} {...a11y} />
  return (
    <svg className="avatar" viewBox="0 0 100 100" width={size} height={size} focusable="false" {...a11y}>
      <circle cx="50" cy="50" r="50" fill={p.bg} />
      <path d="M14 100c2-20 17-30 36-30s34 10 36 30z" fill={p.shirt} />
      <rect x="43" y="58" width="14" height="14" rx="5" fill={p.skin} />
      <ellipse cx="50" cy="44" rx="21" ry="24" fill={p.skin} />
      <path d={HAIR[p.style]} fill={p.hair} />
      <circle cx="42" cy="46" r="2.4" fill="#1d1d1d" />
      <circle cx="58" cy="46" r="2.4" fill="#1d1d1d" />
      <path d="M43 56c4 4 10 4 14 0" fill="none" stroke="#5a2e1e" strokeWidth="2.2" strokeLinecap="round" />
      {p.glasses && <g fill="none" stroke="#3a3a3a" strokeWidth="2"><circle cx="42" cy="46" r="6" /><circle cx="58" cy="46" r="6" /><path d="M48 46h4" /></g>}
    </svg>
  )
}
