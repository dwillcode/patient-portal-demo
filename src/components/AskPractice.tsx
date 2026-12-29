import type { ReactNode } from 'react'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { usePortal } from '../store'
import { NameIn } from './PersonLink'
import { providerById } from './Provider'
import { ReachPractice } from './Reach'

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
