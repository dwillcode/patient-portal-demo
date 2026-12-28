import type { ReactNode } from 'react'
import { providers, type Provider } from '../data/patient'
import { providerPhotos, providerSprite } from '../data/photos'
import { link, parseHash, pinAddress } from '../nav'
import { usePortal } from '../store'
import { useT } from '../i18n'
import { Face } from './Avatar'

export const providerById = (id: string) => providers.find(p => p.id === id)
export const providerByName = (name?: string) => providers.find(p => p.name === name)

/** A provider's photo, or an icon for a team. Always beside the name, so it's hidden from screen readers. */
export function ProviderPhoto({ id, size = 32 }: { id: string; size?: number }) {
  const photo = providerPhotos[id]
  if (photo) return <Face photo={photo} sheet={providerSprite} size={size} />
  const icon = providerById(id)?.icon
  return (
    <span className="avatar team-icon" style={{ width: size, height: size }} aria-hidden="true" data-team={id}>
      {icon && <svg viewBox="0 0 24 24" className="icon"><path d={icon} /></svg>}
    </span>
  )
}

/** A provider's name, linked to their card on the Care Team page (plain text when that page is open). */
export function ProviderLink({ id, recordId, children }: { id: string; recordId?: string; children?: ReactNode }) {
  const { recordId: open } = usePortal()
  const { td } = useT()
  const text = children ?? td(providerById(id)?.name ?? id)
  const other = recordId && recordId !== open ? recordId : ''
  if (!other && parseHash().route === 'care-team') return <>{text}</>
  return <a className="name-link" data-provider={id} href={link('care-team', id, other)} onClick={() => { if (other) pinAddress(open) }}>{text}</a>
}

/** Photo and linked name together. */
export function ProviderName({ id, size }: { id: string; size?: number }) {
  return <span className="prov"><ProviderPhoto id={id} size={size} /><ProviderLink id={id} /></span>
}

/**
 * Who looks after the open record: its primary care provider first, then anyone
 * it has a visit or message with, then the nurse team and the billing office.
 */
export function useCareTeam(): Provider[] {
  const { data, appointments, threads, canSee } = usePortal()
  const ids = new Set([
    data.patient.pcpId,
    ...appointments.map(a => a.providerId),
    ...(canSee('messages') ? threads.map(th => th.providerId) : []),
  ])
  const team = [...ids].map(providerById).filter((p): p is Provider => !!p)
  return [...team.filter(p => !p.icon), ...providers.filter(p => p.icon)]
}
