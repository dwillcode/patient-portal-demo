import type { ReactNode } from 'react'
import type { Urgent } from '../assistant/guard'
import { useConfig } from '../config/live'
import { useT } from '../i18n'

const digits = (n: string) => n.replace(/\D/g, '')

/** Appears at once, with no animation: nothing should delay a 911 message. */
export function UrgentNotice({ kind, onChange, body, children }: { kind: NonNullable<Urgent>; onChange?: () => void; body?: string; children?: ReactNode }) {
  const { t } = useT()
  const { practice: clinic } = useConfig()
  const x = t.prep, crisis = kind === 'crisis'
  return (
    <div className="prep-note bad urgent" role="alert" data-notice={kind}>
      <p className="urgent-h"><strong>{crisis ? x.crisisH : x.urgentH}</strong></p>
      <p>{body ?? (crisis ? x.crisisBody : x.urgentBody)}</p>
      <div className="row">
        {crisis && <><a className="btn danger" href="tel:988">{x.call988}</a><a className="btn danger" href="sms:988">{x.text988}</a></>}
        <a className="btn danger" href="tel:911">{x.call911}</a><a className="btn danger" href="sms:911">{x.text911}</a>
      </div>
      <p>{x.urgentNot(clinic.name, clinic.phone)} <a href={`tel:${digits(clinic.phone)}`}>{x.call(clinic.phone)}</a></p>
      {onChange && <button type="button" className="btn ghost sm" onClick={onChange}>{x.change}</button>}
      {children}
    </div>
  )
}
