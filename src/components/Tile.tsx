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
