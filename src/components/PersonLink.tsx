import type { ReactNode } from 'react'
import { records } from '../data/households'
import { fmtDate } from '../lib'
import { useT } from '../i18n'
import { link, parseHash, pinAddress } from '../nav'
import { usePortal } from '../store'

/**
 * A patient's name, linked to that person's Home page. It's plain text when
 * that page is already open or the account can't open the record. The spoken
 * name has the full name and date of birth, since two patients can share a name.
 */
export function PersonLink({ recordId, children }: { recordId: string; children?: ReactNode }) {
  const { persona, recordId: open } = usePortal()
  const { t } = useT()
  const { name, dob } = records[recordId].patient
  const text = children ?? name
  const onTheirHome = recordId === open && (parseHash().route || 'home') === 'home'
  if (onTheirHome || !persona.access.some(a => a.recordId === recordId)) return <>{text}</>
  return (
    <a className="name-link" href={link('home', '', recordId)} aria-label={`${name}, ${t.dob(fmtDate(dob))}`} onClick={() => pinAddress(open)}>{text}</a>
  )
}

/** A sentence about a patient, with the first mention of their first name linked. */
export function NameIn({ text, recordId }: { text: string; recordId?: string }) {
  const first = recordId && records[recordId].patient.preferred
  const at = first ? text.indexOf(first) : -1
  if (!recordId || !first || at < 0) return <>{text}</>
  return <>{text.slice(0, at)}<PersonLink recordId={recordId}>{first}</PersonLink>{text.slice(at + first.length)}</>
}
