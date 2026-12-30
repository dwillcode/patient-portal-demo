import { TEEN_PARTS } from '../choices'
import { useEffect, useState } from 'react'
import { canOpen, records } from '../data/households'
import { audit } from '../security/audit'
import { usePortal } from '../store'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { fmtDate } from '../lib'
import { Avatar } from './Avatar'
import { Badge } from './ui'
import { NameIn, PersonLink } from './PersonLink'
import { NextToCalendar, QuickActions, TodoList, useTodos } from './Todo'

export type FamilyMode = 'me' | 'all'
const KEY = 'ppd.family'

/** Remembers "Just me" or "Everyone in my care" for this browser session. */
export function useFamilyMode(): [FamilyMode, (m: FamilyMode) => void] {
  const [mode, set] = useState<FamilyMode>(() => { try { return sessionStorage.getItem(KEY) === 'me' ? 'me' : 'all' } catch { return 'all' } })
  return [mode, (m: FamilyMode) => { try { sessionStorage.setItem(KEY, m) } catch { /* storage blocked */ } set(m) }]
}

export function FamilyToggle({ mode, onChange }: { mode: FamilyMode; onChange: (m: FamilyMode) => void }) {
  const { t } = useT()
  return (
    <fieldset className="family-toggle">
      <legend className="sr">{t.family.show}</legend>
      <div className="seg">
        {(['me', 'all'] as const).map(m => (
          <label key={m} className="seg-opt"><input type="radio" name="family-mode" value={m} checked={mode === m} onChange={() => onChange(m)} /><span>{m === 'me' ? t.family.justMe : t.family.everyone}</span></label>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * One bucket per record the account holder can open, listing only what's new
 * or needs doing, so nobody has to compare rows to find it. A limited (teen)
 * record says that some items are private and shows nothing from them. Showing
 * this is logged for every record on it.
 */
export function FamilySnapshot() {
  const { persona, chooseRecord } = usePortal()
  const { t, td } = useT()
  const { features } = useConfig()
  const todos = useTodos()
  const f = t.family

  useEffect(() => {
    for (const a of persona.access) audit.record(persona.user.id, 'FAMILY_VIEW', `Patient/${a.recordId}/snapshot`)
  }, [persona])

  return (
    <section className="family" aria-labelledby="family-title">
      <div className="card-head"><h2 id="family-title">{f.title}</h2></div>
      <p className="muted">{f.lead}</p>
      <ul className="family-grid" role="list">
        {persona.access.map(a => {
          const pt = records[a.recordId].patient
          const self = a.relation === 'self'
          const { items, count } = todos(a.recordId)
          const hidden = a.level === 'limited' ? [] : (['appointments', 'results', 'messages', 'medications', 'billing'] as const).filter(s => !canOpen(a, s) && (s !== 'billing' || features.billing))
          return (
            <li key={a.recordId} className="family-card" data-record={a.recordId}>
              <div className="family-who">
                <Avatar recordId={a.recordId} size={56} decorative />
                <div>
                  <h3><PersonLink recordId={a.recordId} /></h3>
                  <p className="muted small">{t.dob(fmtDate(pt.dob))} · {self ? f.you : td(a.label)}</p>
                </div>
                <span className="family-badges">
                  {a.level === 'limited' && <Badge tone="warn">{t.record.limited}</Badge>}
                  {count > 0 && <Badge tone="info">{t.todo.count(count)}</Badge>}
                </span>
              </div>
              <TodoList items={items} count={count} person={pt.name} />
              {a.level === 'limited' && <p className="small"><NameIn text={a.shared ? `${t.choices.sharedParts(pt.preferred, a.shared.map(s => t.routes[s]))} ${f.privateRest(pt.preferred, TEEN_PARTS.filter(s => !canOpen(a, s)).map(s => t.routes[s]))}` : f.private(pt.preferred)} recordId={a.recordId} /></p>}
              {hidden.length > 0 && <p className="muted small">{f.notShared(hidden.map(s => t.routes[s]).join(', '))}</p>}
              <div className="row">
                <QuickActions recordId={a.recordId} />
                {!self && <button className="btn ghost sm" onClick={() => chooseRecord(a.recordId)}>{f.open(pt.preferred)}<span className="sr">, {t.dob(fmtDate(pt.dob))}</span></button>}
                <NextToCalendar recordId={a.recordId} />
              </div>
            </li>
          )
        })}
      </ul>
      <p className="muted small">{f.logged}</p>
    </section>
  )
}
