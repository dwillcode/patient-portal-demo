import { useState } from 'react'
import { useT } from '../i18n'
import { fmtMonth, num } from '../lib'
import { useFocusItem } from '../nav'
import { Reveal } from './Reveal'

/** The A1c chart's numbers in words and, on request, as a table, so nobody has to read them off the line. */
export function TrendTable({ points, goal, unit, label, start }: { points: { date: string; value: number }[]; goal: number; unit: string; label: string; start: boolean }) {
  const { t } = useT()
  const x = t.trend
  const [open, setOpen] = useState(start)
  useFocusItem('a1c-table', start)
  const first = points[0], last = points[points.length - 1]
  const say = (p: { date: string; value: number }) => `${num(p.value)}${unit}`
  return (
    <>
      <p className="trend-say">{x.way(last.value < first.value ? 'down' : last.value > first.value ? 'up' : 'same', say(first), fmtMonth(first.date), say(last), fmtMonth(last.date))} {x.latest(last.value < goal, `${goal}${unit}`)}</p>
      <button type="button" className="btn ghost sm" aria-expanded={open} aria-controls="a1c-table" onClick={() => setOpen(o => !o)}>{open ? x.hide : x.show}</button>
      <div id="a1c-table"><Reveal>{open && (
        <table className="trend-table" data-item="a1c-table" tabIndex={-1}>
          <caption>{label}</caption>
          <thead><tr>{x.cols.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{points.map(p => <tr key={p.date}><th scope="row">{fmtMonth(p.date)}</th><td>{say(p)}</td><td>{x.goal(p.value < goal, `${goal}${unit}`)}</td></tr>)}</tbody>
        </table>
      )}</Reveal></div>
    </>
  )
}
