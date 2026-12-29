import type { ReactNode } from 'react'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { link } from '../nav'
import { usePortal } from '../store'
import { NameIn } from './PersonLink'
import { providerById } from './Provider'

const digits = (n: string) => n.replace(/\D/g, '')

/** Buttons to reach the practice. Messaging is left out where this account can't use it. */
export function ReachPractice({ providerId, children }: { providerId: string; children?: ReactNode }) {
  const { canSee } = usePortal()
  const { practice } = useConfig()
  const { t, td } = useT()
  return (
    <div className="row">
      {canSee('messages') && <a className="btn ghost sm" href={link('messages', `new-${providerId}`)}>{t.prep.message(td(providerById(providerId)?.name))}</a>}
      <a className="btn ghost sm" href={`tel:${digits(practice.phone)}`}>{t.prep.call(practice.phone)}</a>
      {children}
    </div>
  )
}

/** Sends questions about a result or a medicine to the practice. */
export function AskPractice({ about, providerId, children }: { about: 'result' | 'medicine'; providerId: string; children?: ReactNode }) {
  const { who, canSee } = usePortal()
  const { practice: clinic } = useConfig()
  const { t, td } = useT()
  const x = t.prep
  const doc = td(providerById(providerId)?.name)
  const body = !canSee('messages') ? t.helper.callOnly(clinic.name, clinic.phone) : about === 'result' ? x.practice(who, doc, clinic.name, clinic.phone) : x.medicine(doc, clinic.name, clinic.phone)
  return (
    <div className="prep-note info" data-notice={about}>
      <p><strong>{about === 'result' ? x.practiceH : x.medicineH}</strong> <NameIn text={body} /></p>
      <ReachPractice providerId={providerId}>{children}</ReachPractice>
    </div>
  )
}
