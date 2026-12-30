import { WithStop } from '../guide/Guide'
import type { StopId } from '../guide/stops'
import { OnThisPage } from '../components/Jump'
import { useRef, useState, type ReactNode } from 'react'
import { PageHead } from '../components/ui'
import { WhoCanOpen } from '../components/WhoCanOpen'
import { NameIn } from '../components/PersonLink'
import { PharmacyPicker } from '../components/PharmacyPicker'
import { Radio } from '../components/Radio'
import { NeedsFields } from '../components/Needs'
import { Reveal } from '../components/Reveal'
import { Terms, TermScope } from '../components/Terms'
import { grantsOn, needsOf, setNeeds, setWritten, writtenOf, remindOf, setRemind, setSharing, setTiming, SHAREABLE, sharingOf, TEEN_PARTS, timingOf, useChoices, type RemindBy, type Shareable, type Timing } from '../choices'
import { useConfig } from '../config/live'
import { useT } from '../i18n'
import { fmtDate, fmtDay, fmtTime } from '../lib'
import { link, routeItem, useFocusItem } from '../nav'
import { maskEmail, maskTail } from '../security/mask'
import { usePortal } from '../store'

/** A card a link can point at: #choices/<id> puts focus on its heading. */
function Part({ id, title, children, stop }: { stop?: StopId; id: string; title: string; children: ReactNode }) {
  return <TermScope><section className="card choice-card"><div className="card-head"><WithStop id={stop}><h2 data-item={id} tabIndex={-1}><Terms text={title} /></h2></WithStop></div>{children}</section></TermScope>
}
const focusPart = (id: string) => setTimeout(() => document.querySelector<HTMLElement>(`[data-item="${id}"]`)?.focus(), 0)

/** #choices: who can see the record, communication needs, when results show, the pharmacy and reminders. */
export function Choices() {
  const { t } = useT()
  const { canSee } = usePortal()
  useFocusItem(routeItem(), true)
  return (
    <>
      <PageHead title={t.choices.title} lead={t.choices.lead} />
      <OnThisPage />
      <SharingPart />
      <NeedsPart />
      <TimingPart />
      {canSee('medications') && <PharmacyPart />}
      <RemindPart />
    </>
  )
}

function SharingPart() {
  const { self, access, data } = usePortal()
  const { t } = useT()
  const x = t.choices
  const { practice } = useConfig()
  if (!self) {
    return (
      <Part id="sharing" title={x.yourAccess}>
        <p><NameIn text={access.relation === 'caregiver' ? x.theyChoose(data.patient.preferred) : access.level === 'limited' ? x.policyTeen(data.patient.preferred) : x.policy} /></p>
        {access.shared && <p><NameIn text={x.sharedParts(data.patient.preferred, access.shared.map(s => t.routes[s]))} /></p>}
        <WhoCanOpen />
        {access.hidden && <p><NameIn text={x.notShared(data.patient.preferred, access.hidden.map(s => t.routes[s]))} /></p>}
      </Part>
    )
  }
  const grants = grantsOn(data.patient.id), teen = grants.some(g => g.access.level === 'limited')
  return (
    <Part id="sharing" title={x.who} stop={teen ? undefined : 'sharing'}>
      {teen && <p>{x.teenAlways}</p>}
      {grants.length ? grants.map(g => <Grant key={g.user.id} {...g} />) : <p>{x.nobody(practice.phone)}</p>}
      {teen && <><p className="note small"><Terms text={x.teenNever} /></p><p className="note small"><Terms text={x.teenSafety} /></p></>}
    </Part>
  )
}

function Grant({ user, access }: ReturnType<typeof grantsOn>[number]) {
  const { recordId, log, toast } = usePortal()
  const { t } = useT()
  const x = t.choices
  const { features } = useConfig()
  const [asking, setAsking] = useState(false)
  const { hidden, stopped } = sharingOf(useChoices(), recordId, user.id)
  const teen = access.level === 'limited'
  // A teen has the same switches for each parent.
  const key = teen ? `share-${user.id}` : 'share'
  const parts = teen ? TEEN_PARTS : SHAREABLE.filter(s => s !== 'billing' || features.billing)

  const turn = (s: Shareable, on: boolean) => {
    setSharing(recordId, user.id, { hidden: SHAREABLE.filter(k => (k === s ? !on : hidden.includes(k))) })
    log('SHARING_CHANGED', `sharing/${user.id}/${s}-${on ? 'on' : 'off'}`)
    toast(on ? x.nowSees(user.name, t.routes[s]) : x.nowHidden(user.name, t.routes[s]))
  }
  const stop = (v: boolean) => {
    setSharing(recordId, user.id, { stopped: v })
    log(v ? 'SHARING_STOPPED' : 'SHARING_CHANGED', `sharing/${user.id}${v ? '' : '/access-on'}`)
    toast(v ? x.stopped(user.name) : x.restarted(user.name))
    setAsking(false)
    focusPart('sharing')
  }
  return (
    <div className="grant">
      <h3>{user.name}</h3>
      {stopped ? (
        <>
          <p>{x.stopped(user.name)}</p>
          <button type="button" className="btn ghost" onClick={() => stop(false)}>{x.shareAgain}</button>
        </>
      ) : (
        <>
          <p className="muted small">{x.since(fmtDate(access.grantedOn!), fmtDate(access.expires!))}</p>
          <fieldset className="setting">
            <legend>{teen ? x.teenChoose(user.name) : x.canSee(user.name)}</legend>
            {parts.map(s => (
              <div key={s} className="setting">
                <label className="switch"><input type="checkbox" role="switch" name={`${key}-${s}`} checked={!hidden.includes(s)} aria-describedby={`${key}-${s}-hint`} onChange={e => turn(s, e.target.checked)} /><span>{t.routes[s]}</span></label>
                <p id={`${key}-${s}-hint`} className="muted small"><Terms text={x.parts[s]} /></p>
              </div>
            ))}
          </fieldset>
          {!teen && <p className="note small"><Terms text={x.mixed(user.name)} /></p>}
          {teen ? null : asking ? (
            <div className="confirm" role="group" aria-label={x.stopQ(user.name)}>
              <span>{x.stopQ(user.name)}</span>
              <button type="button" className="btn danger sm" onClick={() => stop(true)}>{x.stopYes}</button>
              <button type="button" autoFocus className="btn ghost sm" onClick={() => { setAsking(false); focusPart('sharing') }}>{x.stopNo}</button>
            </div>
          ) : <button type="button" className="btn ghost" onClick={() => setAsking(true)}>{x.stop(user.name)}</button>}
        </>
      )}
    </div>
  )
}

/** Saved once here, then used for every visit, message and check-in. */
function NeedsPart() {
  const { persona, recordId, who, canSee, log, toast } = usePortal()
  const { t } = useT()
  const x = t.needs, uid = persona.user.id
  const c = useChoices(), written = writtenOf(c, uid), needs = needsOf(c, recordId)
  // What someone needs is never written to the log, only that it changed.
  const saved = () => { log('NEEDS_CHANGED', 'communication-needs'); toast(x.saved) }
  const typed = useRef(false)
  return (
    <Part id="needs" title={x.title} stop="needs">
      <fieldset className="setting">
        <legend>{x.contactQ}</legend>
        <Radio name="written" value="any" checked={!written} label={x.any} onChange={() => { setWritten(uid, false); saved() }} />
        <Radio name="written" value="only" checked={written} label={x.written} hint={x.writtenHint} onChange={() => { setWritten(uid, true); saved() }} />
      </fieldset>
      {persona.access.length > 1 && <p className="muted small">{x.contactAll}</p>}
      {canSee('appointments') && (
        <fieldset className="accommodations" onBlur={() => { if (typed.current) { typed.current = false; saved() } }}>
          <legend>{x.visitQ}</legend>
          <p className="muted small"><NameIn text={x.visitHint(who)} /></p>
          <NeedsFields value={needs} video onChange={(next, k) => { setNeeds(recordId, next); if (k === 'other') typed.current = true; else saved() }} />
        </fieldset>
      )}
      <Reveal>{needs.sign && canSee('appointments') && <p><a className="btn ghost sm" href={link('asl')}>{x.asl}</a></p>}</Reveal>
      <p className="muted small">{x.note}</p>
    </Part>
  )
}

function TimingPart() {
  const { persona, log, toast } = usePortal()
  const { t } = useT()
  const x = t.choices, uid = persona.user.id
  const v = timingOf(useChoices(), uid)
  const pick = (k: Timing) => { setTiming(uid, k); log('RESULTS_TIMING_CHANGED', `results-timing/${k}`); toast(x.savedAs(x.timing[k])) }
  return (
    <Part id="results" title={x.when}>
      <fieldset className="setting">
        <legend>{x.whenQ}</legend>
        {(['now', 'reviewed'] as const).map(k => <Radio key={k} name="timing" value={k} checked={v === k} label={x.timing[k]} hint={x.timingHint[k]} onChange={() => pick(k)} />)}
      </fieldset>
      <p className="muted small"><Terms text={persona.access.length > 1 ? x.timingAll : x.timingOne} /></p>
    </Part>
  )
}

function PharmacyPart() {
  const { who } = usePortal()
  const { t } = useT()
  const x = t.choices
  return (
    <Part id="pharmacy" title={x.pharmacy}>
      <p><NameIn text={x.pharmacyLead(who)} /></p>
      <PharmacyPicker />
      <p className="muted small">{x.pharmacyNote}</p>
    </Part>
  )
}

/** Reminders say that something is waiting, never what: other people can see a locked phone. */
function RemindPart() {
  const { persona, data, self, allAppointments, log, toast } = usePortal()
  const { t } = useT()
  const x = t.choices, uid = persona.user.id
  const { practice } = useConfig()
  const v = remindOf(useChoices(), uid)
  const next = allAppointments[persona.access[0].recordId].filter(a => a.status === 'Upcoming').sort((a, b) => a.start.localeCompare(b.start))[0]
  const pick = (k: RemindBy) => { setRemind(uid, k); log('REMINDERS_CHANGED', `reminders/${k}`); toast(x.savedAs(x.remind[k])) }
  const lines = [next && x.remindVisit(fmtDay(next.start), fmtTime(next.start)), x.remindMessage, x.remindNew].filter((s): s is string => !!s)
  const email = `${persona.user.name.toLowerCase().replace(' ', '.')}@example.com`
  return (
    <Part id="reminders" title={x.reminders}>
      {!self && <p><NameIn text={x.remindYou(data.patient.preferred)} /></p>}
      <fieldset className="setting">
        <legend>{x.remindQ}</legend>
        <div className="seg">
          {(['text', 'email', 'both', 'none'] as const).map(k => <label key={k} className="seg-opt"><input type="radio" name="remind" value={k} checked={v === k} onChange={() => pick(k)} /><span>{x.remind[k]}</span></label>)}
        </div>
      </fieldset>
      {/* One preview for each way they'll get it. */}
      {(['text', 'email'] as const).map(k => (
        <Reveal key={k}>{(v === k || v === 'both') && (
          <figure className="phone" data-by={k}>
            <figcaption><strong>{x.simulated}</strong> {k === 'text' ? x.phoneText(maskTail(persona.user.phone, 4).slice(-4)) : x.phoneEmail(maskEmail(email))}</figcaption>
            <ul>{lines.map(l => <li key={l}><strong>{practice.name}</strong><span>{l}</span></li>)}</ul>
          </figure>
        )}</Reveal>
      ))}
      <p className="muted small">{v === 'none' ? x.noneNote : x.remindNote}</p>
    </Part>
  )
}
