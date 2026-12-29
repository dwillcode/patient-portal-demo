import { OnThisPage } from '../components/Jump'
import { useState } from 'react'
import { Badge, Card, ClinicContact, PageHead } from '../components/ui'
import { NameIn } from '../components/PersonLink'
import { PlaceInfo } from '../components/Place'
import { ReachPractice } from '../components/Reach'
import { ProviderPhoto, useCareTeam } from '../components/Provider'
import { Terms } from '../components/Terms'
import { useConfig } from '../config/live'
import { openSlots, type Provider } from '../data/patient'
import { placeFor, type Place } from '../data/places'
import { link, routeItem, useFocusItem } from '../nav'
import { usePortal } from '../store'
import { useT } from '../i18n'

/** Message this provider, or call or text the clinic where the account can't open messages. */
function Contact({ p, primary }: { p: Provider; primary?: boolean }) {
  const { canSee } = usePortal()
  const { t, td } = useT()
  const x = t.team
  const cls = primary ? 'btn primary sm' : 'btn ghost sm'
  return canSee('messages')
    ? <a className={cls} href={link('messages', `new-${p.id}`)}>{x.message}<span className="sr">{x.messageTo(td(p.name))}</span></a>
    : <ReachPractice providerId={p.id} about={td(p.name)} />
}

export function CareTeam() {
  const { data, who } = usePortal()
  const { features } = useConfig()
  const { t, td } = useT()
  const x = t.team
  const team = useCareTeam()
  const pcp = data.patient.pcpId
  const [linked] = useState(() => { const id = routeItem(); return team.some(p => p.id === id) ? id : '' })
  useFocusItem(linked, !!linked)
  const needs = [
    { need: x.needs.nurse, id: 'nurse' }, { need: x.needs.pcp, id: pcp },
    { need: x.needs.park, id: 'park' }, { need: x.needs.billing, id: 'billing' },
  ].flatMap(n => { const p = team.find(y => y.id === n.id); return p ? [{ need: n.need, p }] : [] })
  const where = [...new Set(team.map(p => placeFor(p.place)).filter((p): p is Place => !!p))]

  return (
    <>
      <PageHead title={x.title} lead={<NameIn text={x.lead(who)} />} />
      <OnThisPage />
      <Card title={x.whoToContact}>
        <p className="error-box"><strong>{t.contact.emergency}</strong></p>
        <ul className="list needs">
          {needs.map(({ need, p }) => (
            <li key={p.id}>
              <span className="prov"><ProviderPhoto id={p.id} size={44} /><span><strong><Terms text={need} /></strong><br /><span className="muted">{td(p.name)}</span></span></span>
              <Contact p={p} />
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid2">
        {team.map(p => (
          <Card key={p.id} className={p.id === linked ? 'provider is-target' : 'provider'}>
            <div className="provider-top">
              <ProviderPhoto id={p.id} size={88} />
              <div>
                <h2 data-item={p.id} tabIndex={-1}>{td(p.name)}</h2>
                <p className="muted"><Terms text={td(p.role)} /></p>
                {p.id === pcp && <Badge tone="good">{x.primary}</Badge>}
              </div>
            </div>
            <h3>{x.helpsWith}</h3>
            <ul className="plain">{x.helps[p.id].map(h => <li key={h}><Terms text={h} /></li>)}</ul>
            {p.place && <p className="muted">{td(p.place)}</p>}
            <div className="row">
              <Contact p={p} primary />
              {features.booking && openSlots[p.id] && <a className="btn ghost sm" href={link('appointments', `new-${p.id}`)}>{t.appts.book}<span className="sr">{t.appts.withDoc(td(p.name))}</span></a>}
            </div>
          </Card>
        ))}
      </div>

      <Card title={x.where}>
        <div className="places">{where.map(p => <PlaceInfo key={p.name} place={p} />)}</div>
      </Card>
      <Card><ClinicContact /></Card>
    </>
  )
}
