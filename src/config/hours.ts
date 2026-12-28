import { DAYS, type Day, type Hours } from './schema'

type L = 'en' | 'es'
const names: Record<L, Record<Day, string>> = {
  en: { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' },
  es: { mon: 'lunes', tue: 'martes', wed: 'miércoles', thu: 'jueves', fri: 'viernes', sat: 'sábado', sun: 'domingo' },
}
const time = (t: string, l: L) => {
  const [h, m] = t.split(':').map(Number)
  const half = h < 12 ? (l === 'en' ? 'AM' : 'a. m.') : l === 'en' ? 'PM' : 'p. m.'
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${half}`
}

/** "weekdays 8 AM to 6 PM", or "Monday to Thursday 8 AM to 6 PM, Friday 8 AM to 1 PM". Days in a row with the same hours are joined. */
export function hoursText(hours: Record<Day, Hours | null>, l: L): string {
  const runs: { from: Day; to: Day; h: Hours }[] = []
  let last: Day | null = null
  for (const d of DAYS) {
    const h = hours[d], run = runs.at(-1)
    if (h && run && run.to === last && run.h.open === h.open && run.h.close === h.close) run.to = d
    else if (h) runs.push({ from: d, to: d, h })
    last = d
  }
  return runs.map(({ from, to, h }) => {
    const n = names[l]
    const [a, b] = [time(h.open, l), time(h.close, l)]
    if (l === 'en') return `${from === 'mon' && to === 'fri' ? 'weekdays' : from === to ? n[from] : `${n[from]} to ${n[to]}`} ${a} to ${b}`
    return `${from === to ? `los ${n[from]}${/o$/.test(n[from]) ? 's' : ''}` : `de ${n[from]} a ${n[to]}`} de ${a} a ${b}`
  }).join(', ')
}
