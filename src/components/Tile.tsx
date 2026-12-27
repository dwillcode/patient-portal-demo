import { useId, type ReactNode } from 'react'
import { Avatar } from './Avatar'

/**
 * A Home tile: one link, no controls inside it. It shows what tapping does
 * (the action label, e.g. "Read message") and, on accounts with more than one
 * person, whose record it's about. The accessible name starts with the action,
 * then the person, then the facts, so it holds all the visible words (WCAG 2.5.3).
 */
export function Tile({ href, label, main, detail, cta, recordId, person }: {
  href: string; label: string; main: ReactNode; detail?: ReactNode; cta: string; recordId?: string; person?: string
}) {
  const id = useId()
  const parts = [`${id}c`, person && `${id}p`, `${id}k`, `${id}m`, detail && `${id}d`].filter(Boolean).join(' ')
  return (
    <a className="tile" href={href} aria-labelledby={parts} data-cta={cta}>
      <span className="tile-top">
        {recordId && <Avatar recordId={recordId} size={36} decorative />}
        <span className="tile-k" id={`${id}k`}>{label}</span>
      </span>
      {person && <span className="sr" id={`${id}p`}>{person}</span>}
      <strong id={`${id}m`}>{main}</strong>
      {detail && <span className="tile-d" id={`${id}d`}>{detail}</span>}
      <span className="tile-cta" id={`${id}c`}>{cta}</span>
    </a>
  )
}

/** One row on a family card: a link with its action label, or plain text when the item is private. */
export function FamilyRow({ href, label, value, cta, person }: { href?: string; label: string; value: ReactNode; cta?: string; person: string }) {
  const id = useId()
  if (!href || !cta) return <li className="fam-row"><span className="fam-k">{label}</span><span className="fam-v">{value}</span></li>
  return (
    <li>
      <a className="fam-row link" href={href} aria-labelledby={`${id}c ${id}p ${id}k ${id}v`} data-cta={cta}>
        <span className="fam-k" id={`${id}k`}>{label}</span>
        <span className="sr" id={`${id}p`}>{person}</span>
        <span className="fam-v" id={`${id}v`}>{value}</span>
        <span className="fam-cta" id={`${id}c`}>{cta}</span>
      </a>
    </li>
  )
}
