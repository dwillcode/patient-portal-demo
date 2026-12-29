import { ProviderPhoto, providerByName } from '../components/Provider'
import { Terms } from '../components/Terms'
import { NameIn } from '../components/PersonLink'
import type { Medication } from '../data/patient'
import { usePortal } from '../store'
import { useT } from '../i18n'
import { Badge, Card, PageHead } from '../components/ui'
import { fmtDate } from '../lib'
import { useState } from 'react'
import { pharmacyOf, useChoices } from '../choices'
import { link, routeItem, useFocusItem } from '../nav'

export function Medications() {
  const { refills, setRefills, log, toast, data, who, recordId } = usePortal()
  const pharmacy = pharmacyOf(useChoices(), recordId)
  const { t, td } = useT()
  const x = t.meds
  const medications = data.medications
  const [linked] = useState(() => { const id = routeItem(); return medications.some(m => m.id === id) ? id : '' })
  useFocusItem(linked, !!linked)
  const request = (m: Medication) => {
    setRefills(r => ({ ...r, [m.id]: new Date().toISOString() }))
    log('REFILL_REQUESTED', `medication/${m.id}`)
    toast(m.refillsLeft > 0 ? x.refillSent(td(m.name), pharmacy.name) : x.renewAsked(m.prescriber, td(m.name)))
  }
  return (
    <>
      <PageHead stop="terms" title={x.title} lead={<NameIn text={x.lead(who)} />} />
      {medications.length === 0 && <Card><p className="empty">{x.none}</p></Card>}
      {medications.length > 0 && <p>{x.goTo(pharmacy.name)} <a href={link('choices', 'pharmacy')}>{x.changePharmacy}</a></p>}
      <div className="meds">
        {medications.map(m => (
          <Card key={m.id} className={m.id === linked ? 'med is-target' : 'med'}>
            <div className="med-top">
              <div><h2 data-item={m.id} tabIndex={-1}><Terms text={td(m.name)} /></h2><span className="muted"><Terms text={td(m.dose)} /> · {x.forCondition(td(m.forCondition))}</span></div>
              {m.refillsLeft > 0 ? <Badge tone="good">{x.refillsLeft(m.refillsLeft)}</Badge> : <Badge tone="warn">{x.needsRenewal}</Badge>}
            </div>
            <p className="directions">{td(m.directions)}</p>
            <p className="muted small prov"><ProviderPhoto id={providerByName(m.prescriber)?.id ?? ''} size={28} /><span><NameIn text={x.by(m.prescriber, fmtDate(m.lastFilled))} /></span></p>
            {refills[m.id] ? (
              <p className="done" role="status">{x.requested}</p>
            ) : (
              <button className="btn primary sm" onClick={() => request(m)}>{m.refillsLeft > 0 ? x.refill : x.renew}</button>
            )}
          </Card>
        ))}
      </div>
    </>
  )
}
