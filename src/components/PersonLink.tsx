import type { ReactNode } from 'react'
import { records } from '../data/households'
import { fmtDate } from '../lib'
import { useT } from '../i18n'
import { providers } from '../data/patient'
import { ProviderLink } from './Provider'
import { Terms } from './Terms'
import { link, parseHash, pinAddress } from '../nav'
import { usePortal } from '../store'

/**
 * A patient's name, linked to that person's Home page. It's plain text when
 * that page is already open or the account can't open the record. The spoken
 * name has the full name and date of birth, since two patients can share a name.
 * An account with one person has no such mix-up, so there it's just the name.
 */
export function PersonLink({ recordId, children }: { recordId: string; children?: ReactNode }) {
  const { persona, recordId: open } = usePortal()
  const { t } = useT()
  const { name, dob } = records[recordId].patient
  const text = children ?? name
  const onTheirHome = recordId === open && (parseHash().route || 'home') === 'home'
  if (onTheirHome || !persona.access.some(a => a.recordId === recordId)) return <>{text}</>
  return (
    <a className="name-link" href={link('home', '', recordId)} aria-label={persona.access.length > 1 ? `${name}, ${t.dob(fmtDate(dob))}` : undefined} onClick={() => pinAddress(open)}>{text}</a>
  )
}

/** How page text names each provider: "Dr. Amara Okafor", "Dr. Okafor" or, in Spanish, "Dra. Okafor". */
const doctors = new Map(providers.filter(p => !p.icon).flatMap(p => {
  const last = p.name.split(' ').at(-1)
  return [p.name, `Dr. ${last}`, `Dra. ${last}`].map(form => [form, p.id] as const)
}))

/**
 * Text that names people, with every name linked and glossary terms marked: the patient it's about (the
 * open record unless recordId says otherwise), the account holder and their providers.
 */
export function NameIn({ text, recordId }: { text: string; recordId?: string }) {
  const { persona, recordId: open } = usePortal()
  const about = recordId ?? open
  const { name, preferred } = records[about].patient
  const own = persona.access[0].recordId
  // Longest first, so "Evelyn Bell" is one link and not "Evelyn" plus "Bell".
  const parts = text.split(new RegExp(`\\b(${[...doctors.keys(), name, records[own].patient.name, preferred, records[own].patient.preferred].join('|').replaceAll('.', '\\.')})\\b`))
  return <>{parts.map((part, i) => (i % 2 ? doctors.has(part) ? <ProviderLink key={i} id={doctors.get(part)!} recordId={recordId}>{part}</ProviderLink> : <PersonLink key={i} recordId={part === name || part === preferred ? about : own}>{part}</PersonLink> : <Terms key={i} text={part} />))}</>
}
