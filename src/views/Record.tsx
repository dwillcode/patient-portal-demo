import { OnThisPage } from '../components/Jump'
import { ProviderName } from '../components/Provider'
import { Term, Terms } from '../components/Terms'
import { Badge, Card, Masked, PageHead } from '../components/ui'
import { Avatar } from '../components/Avatar'
import { photos } from '../data/photos'
import { NameIn, PersonLink } from '../components/PersonLink'
import { fmtDate } from '../lib'
import { maskEmail } from '../security/mask'
import { usePortal } from '../store'
import { useT } from '../i18n'
import { useConfig } from '../config/live'
import { wholeCare } from '../choices'
import { ConnectCard, OutsideRecords, Readings } from './Connections'
import { coParents } from '../kept'
import { WhoCanOpen } from '../components/WhoCanOpen'
import { link, routeItem } from '../nav'
import { DownloadRecord, ShareRecord, TakeCard } from './TakeRecord'

/** Who can open this record, and on what authority. Shown on every record. */
function AccessCard() {
  const { persona, access, self, data } = usePortal()
  const { t, td } = useT()
  const x = t.record
  if (self) {
    const others = persona.access.filter(a => a.relation !== 'self')
    return (
      <Card title={x.recordsYouCanOpen}>
        {others.length ? (
          <ul className="list">
            {others.map(a => (
              <li key={a.recordId}>
                <span><strong><PersonLink recordId={a.recordId} /></strong><br /><span className="muted small">{x.accessUntil(td(a.label), a.relation === 'caregiver', fmtDate(a.expires!))}</span></span>
                <Badge tone={a.level === 'full' && !a.hidden ? 'good' : 'warn'}>{a.hidden ? t.choices.someShared : a.level === 'full' ? x.full : x.limited}</Badge>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{x.onlyOwn}</p>}
        <p><a href={link('choices', 'sharing')}>{t.choices.seeWho}</a></p>
      </Card>
    )
  }
  return (
    <Card title={x.yourAccess} aside={<Badge tone={access.level === 'full' && !access.hidden ? 'good' : 'warn'}>{access.hidden ? t.choices.someShared : access.level === 'full' ? x.full : x.limited}</Badge>}>
      <dl className="facts">
        <div><dt>{x.recordOf}</dt><dd><PersonLink recordId={data.patient.id} /> ({td(access.label).toLowerCase()})</dd></div>
        <div><dt>{x.type}</dt><dd>{access.relation === 'caregiver' ? x.caregiverType : x.parentType}</dd></div>
        {access.grantedBy && <div><dt>{x.grantedBy}</dt><dd><NameIn text={td(access.grantedBy)} />{access.grantedOn ? `, ${fmtDate(access.grantedOn)}` : ''}</dd></div>}
        {access.expires && <div><dt>{x.ends}</dt><dd>{fmtDate(access.expires)}{access.relation === 'caregiver' ? x.unlessRenewed : ''}</dd></div>}
      </dl>
      {access.limitNote && <p className="small"><NameIn text={td(access.limitNote)} /></p>}
      {access.shared && <p className="small"><NameIn text={t.choices.sharedParts(data.patient.preferred, access.shared.map(s => t.routes[s]))} /></p>}
      {access.hidden && <p className="small"><NameIn text={t.choices.notShared(data.patient.preferred, access.hidden.map(s => t.routes[s]))} /></p>}
      <WhoCanOpen />
      <p className="muted small">{x.logged}</p>
    </Card>
  )
}

/** The health summary, #record/download to take a copy, or #record/share to share it. */
export function Record() {
  const { features } = useConfig()
  const { access } = usePortal()
  const item = routeItem()
  if (item === 'download') return <DownloadRecord />
  if (item === 'outside' && features.outside && wholeCare(access)) return <OutsideRecords />
  if (item === 'readings' && features.readings && wholeCare(access)) return <Readings />
  return item === 'share' && features.sharing ? <ShareRecord /> : <Snapshot />
}

function Snapshot() {
  const { data, who, access, persona } = usePortal()
  const { t, td } = useT()
  const x = t.record
  const { patient, summary } = data
  const limited = access.level === 'limited'
  return (
    <>
      <PageHead title={x.title} lead={<NameIn text={x.lead(who)} />} />
      <OnThisPage />
      <div className="grid2">
        <Card title={<NameIn text={x.about(who)} />}>
          <figure className="id-photo">
            <Avatar recordId={patient.id} size={160} />
            <figcaption className="small muted"><Terms text={photos[patient.id] ? x.photoCaption(fmtDate(photos[patient.id].takenOn)) : x.noPhoto} /></figcaption>
          </figure>
          <dl className="facts">
            <div><dt>{x.name}</dt><dd><PersonLink recordId={patient.id} /></dd></div>
            <div><dt>{x.dob}</dt><dd><Masked label={x.dobLabel} value={fmtDate(patient.dob)} /></dd></div>
            <div><dt>{x.mrn}</dt><dd><Masked label={x.mrnLabel} value={patient.mrn} /></dd></div>
            <div><dt>{x.phone}</dt><dd><Masked label={x.phoneLabel} value={patient.phone} /></dd></div>
            <div><dt>{x.email}</dt><dd className="mono">{maskEmail(patient.email)}</dd></div>
            <div><dt>{x.address}</dt><dd><Masked label={x.addressLabel} value={patient.address} visible={5} /></dd></div>
            <div><dt>{x.pcp}</dt><dd><ProviderName id={patient.pcpId} /></dd></div>
          </dl>
          {coParents(patient.id, persona.user.id).length > 0 && <p className="muted small">{t.parents.contact}</p>}
        </Card>
        <AccessCard />
      </div>
      {!limited && (
        <div className="grid2">
          <Card title={x.allergies}>
            {summary.allergies.length ? (
              <ul className="list">
                {summary.allergies.map(a => (
                  <li key={a.name}><span><strong>{td(a.name)}</strong><br /><span className="muted">{td(a.reaction)}</span></span><Badge tone="bad">{td(a.severity)}</Badge></li>
                ))}
              </ul>
            ) : <p className="muted">{x.noAllergies}</p>}
          </Card>
          <Card title={x.conditions}>
            {summary.conditions.length ? <ul className="plain">{summary.conditions.map(c => <li key={c}><Terms text={td(c)} /></li>)}</ul> : <p className="muted">{x.noneOnFile}</p>}
          </Card>
        </div>
      )}
      {!limited && summary.vitals.length > 0 && (
        <Card title={x.vitals} aside={<span className="muted small">{x.fromVisit(fmtDate(summary.vitals[0].date))}</span>}>
          <dl className="vitals">
            {summary.vitals.map(v => <div key={v.label}><dt><Terms text={td(v.label)} /></dt><dd><strong>{v.value}</strong> <span className="muted">{v.unit === 'in' ? <Term id="in">in</Term> : <Terms text={v.unit} />}</span></dd></div>)}
          </dl>
        </Card>
      )}
      <div className="grid2">
        <Card title={x.immunizations}>
          <ul className="list">{summary.immunizations.map(i => <li key={i.name}><span><Terms text={td(i.name)} /></span><span className="muted">{fmtDate(i.date)}</span></li>)}</ul>
        </Card>
        {!limited && (
          <Card title={x.careReminders}>
            {summary.careGaps.length
              ? <ul className="list">{summary.careGaps.map(g => <li key={g.label}><span><Terms text={td(g.label)} /></span><Badge tone={g.due.startsWith('Overdue') ? 'warn' : 'info'}>{td(g.due)}</Badge></li>)}</ul>
              : <p className="muted">{x.nothingDue}</p>}
          </Card>
        )}
      </div>
      <ConnectCard />
      <TakeCard />
    </>
  )
}
