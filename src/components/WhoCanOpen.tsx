import { openers } from '../kept'
import { useT } from '../i18n'
import { usePortal } from '../store'
import { useChoices, effective } from '../choices'
import { canOpen, personas } from '../data/households'
import { NameIn, PersonLink } from './PersonLink'

/** For a parent: everyone who can open this child's record. Names only, never how to reach them. */
export function WhoCanOpen() {
  const { recordId, access, persona } = usePortal()
  const { t } = useT()
  const x = t.parents
  if (access.relation !== 'parent') return null
  return (
    <>
      <p id="who-can-open"><strong>{x.who}</strong></p>
      <ul className="list" aria-labelledby="who-can-open" data-who>
        {openers(recordId).map(o => <li key={o.user.id}><span><strong><PersonLink recordId={o.persona.access[0].recordId} /></strong></span><span className="muted">{o.user.id === persona.user.id ? x.you : o.access.relation === 'self' ? x.patient : x.parent}</span></li>)}
      </ul>
      <p className="muted small">{x.rules}</p>
    </>
  )
}

/** Before someone writes: who else can read messages in this record. */
export function Audience({ id }: { id: string }) {
  const { recordId, access, persona, self, data } = usePortal()
  const { t } = useT()
  const x = t.parents, choices = useChoices(), name = data.patient.preferred
  // A parent isn't told what a teen shares with the other parent.
  const text = access.level === 'limited' ? x.teenReads(name) : (() => {
    const others = personas.map(p => effective(p, choices)).filter(p => p.user.id !== persona.user.id && p.access.some(a => a.recordId === recordId && canOpen(a, 'messages')))
    if (others.length) return x.alsoReads(others.map(p => p.user.name), self ? undefined : name)
    return self && openers(recordId).some(o => o.access.level === 'limited') ? x.onlyYou : ''
  })()
  return text ? <p id={id} className="muted small" data-audience><NameIn text={text} /></p> : null
}
