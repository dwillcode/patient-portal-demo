import { needsFor, needsList } from '../needs'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { urgent } from '../assistant/guard'
import { AddToCalendar } from '../components/AddToCalendar'
import { ErrorLinks, FieldError, type FormError } from '../components/ErrorLinks'
import { NameIn } from '../components/PersonLink'
import { Reveal } from '../components/Reveal'
import { providerById } from '../components/Provider'
import { Terms } from '../components/Terms'
import { UrgentNotice } from '../components/UrgentNotice'
import { pharmacyOf, useChoices } from '../choices'
import { Card, PageHead } from '../components/ui'
import type { Appointment } from '../data/patient'
import { useT } from '../i18n'
import { fmtDay, fmtTime } from '../lib'
import { link } from '../nav'
import { cleanText } from '../security/sanitize'
import { usePortal } from '../store'
import { newCheckIn, type CheckInAnswers } from '../visits'

const MAX = 200
const plainName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toLowerCase()

/** One question with a few answers, as a group screen readers announce. */
function Choice<T extends string>({ name, legend, value, options, onPick, error }: { error?: string; name: string; legend: ReactNode; value: T | '' | undefined; options: [T, string][]; onPick: (v: T) => void }) {
  return (
    <fieldset className="ask" role="radiogroup" aria-required="true" aria-invalid={!!error || undefined} aria-describedby={error && `${name}-error`}>
      <legend>{legend}</legend>
      <FieldError field={name} text={error} />
      <div className={options[0][0] === 'no' ? 'seg pair' : 'seg'}>
        {options.map(([v, label]) => (
          <label key={v} className="seg-opt"><input type="radio" name={name} value={v} checked={value === v} onChange={() => onPick(v)} /><span>{label}</span></label>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * Online check-in, at #appointments/checkin-<visit>. Answers go "to the
 * clinic to review": they never rewrite the record, and they're never logged.
 */
export function CheckIn({ visit }: { visit: Appointment }) {
  const { data, who, persona, checkIns, setCheckIns, setAppointments, log, savedNeeds } = usePortal()
  const { t, td } = useT()
  const pharmacy = pharmacyOf(useChoices(), data.patient.id)
  const x = t.checkIn, r = t.record, p = data.patient
  const a = checkIns[visit.id] ?? newCheckIn()
  const [flagged, setFlagged] = useState<FormError[]>([])
  const [attempt, setAttempt] = useState(0)
  const [okText, setOkText] = useState('')
  const [warn, setWarn] = useState(false)
  const head = useRef<HTMLHeadingElement>(null)
  const topic = useRef<HTMLTextAreaElement>(null)
  const shown = useRef(a.step)
  const set = (v: Partial<CheckInAnswers>) => setCheckIns(all => ({ ...all, [visit.id]: { ...(all[visit.id] ?? newCheckIn()), ...v } }))

  useEffect(() => { if (!checkIns[visit.id]) { log('CHECKIN_STARTED', `appointment/${visit.id}`); set({}) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (shown.current !== a.step || a.done) { shown.current = a.step; head.current?.focus() } }, [a.step, a.done])

  // Someone can't confirm what they can't see, so these show in full here, and the log says so.
  const showsAll = !a.done && (a.step === 0 || a.step === 4)
  useEffect(() => { if (showsAll) log('PHI_REVEAL', `appointment/${visit.id}/contact-and-insurance`) }, [showsAll, a.step]) // eslint-disable-line react-hooks/exhaustive-deps

  const kind = urgent(a.topic)
  // No comes first: it's the usual answer, and nothing is chosen ahead of time.
  const yesNo: ['yes' | 'no', string][] = [['no', x.no], ['yes', x.yes]]
  const same: ['ok' | 'change', string][] = [['ok', x.right], ['change', x.changed]]
  const signed = plainName(a.sign) === plainName(persona.user.name)

  const gaps = (): FormError[] => {
    const out: FormError[] = []
    const need = (ok: unknown, field: string, label: string) => { if (!ok) out.push([field, label]) }
    if (a.step === 0) {
      need(a.contact, 'contact', x.contactQ); need(a.contact !== 'change' || a.contactNote.trim(), 'contactNote', x.missingNote(x.contactShort))
      need(a.plan, 'plan', x.planQ); need(a.plan !== 'change' || a.planNote.trim(), 'planNote', x.missingNote(x.planShort))
    } else if (a.step === 1) {
      for (const m of data.medications) need(a.meds[m.id], `med-${m.id}`, td(m.name))
      need(a.allergies, 'allergies', x.allergyQ); need(a.allergies !== 'change' || a.allergyNote.trim(), 'allergyNote', x.missingNote(r.allergies))
    } else if (a.step === 2) { need(a.hospital, 'hospital', x.hospital); need(a.sick, 'sick', x.sick); need(a.ride, 'ride', x.ride) }
    else if (a.step === 3) { need(a.agree, 'agree', x.agree); need(signed, 'sign', x.signAs(persona.user.name)) }
    return out
  }
  // What was missing at the last try, less what's been answered since.
  const missing = flagged.filter(([f]) => gaps().some(g => g[0] === f))
  const bad = (field: string) => missing.some(m => m[0] === field) || undefined
  const why = (field: string) => (bad(field) ? x.needed : undefined)
  const next = (e: FormEvent) => {
    e.preventDefault()
    const g = gaps()
    setFlagged(g)
    if (g.length) { setAttempt(n => n + 1); return }
    if (a.step === 2 && kind && okText !== a.topic) {
      if (!warn) log('URGENT_NOTICE_SHOWN', `appointment/${visit.id}`)
      setWarn(true)
      return
    }
    setWarn(false)
    if (a.step < 4) { set({ step: a.step + 1 }); return }
    log('CHECKIN_SENT', `appointment/${visit.id}`)
    set({ done: true })
    setAppointments(list => list.map(v => (v.id === visit.id ? { ...v, checkedIn: persona.user.name } : v)))
  }
  const note = (key: 'contactNote' | 'planNote' | 'allergyNote' | 'otherMeds', label: string) => (
    <div className={key === 'otherMeds' ? 'ask' : 'sub'}>
      <label>{label}
        <input name={key} aria-invalid={bad(key)} aria-describedby={bad(key) && `${key}-error`} maxLength={MAX} value={a[key]} onChange={e => set({ [key]: cleanText(e.target.value, MAX) })} />
      </label>
      <FieldError field={key} text={why(key)} />
    </div>
  )
  const said = (v: '' | 'ok' | 'change', text: string) => (v === 'change' ? `${x.changed}: ${text}` : x.right)
  const doc = td(providerById(visit.providerId)?.name)
  const needs = needsList(needsFor(visit, savedNeeds), t)

  const row = (k: string, v: ReactNode, step: number, detail?: string[]) => (
    <div key={k}><dt>{k}</dt><dd>{v}{detail && <ul className="confirmed">{detail.map(d => <li key={d}><Terms text={d} /></li>)}</ul>} <button type="button" className="link-btn" aria-label={x.changeLabel(k)} onClick={() => set({ step })}>{x.change}</button></dd></div>
  )

  return (
    <div className="checkin">
      <p><a href={link('appointments', visit.id)}>← {t.prep.back}</a></p>
      <PageHead title={x.title} lead={<NameIn text={t.prep.lead(td(visit.type), doc, fmtDay(visit.start), fmtTime(visit.start))} />} />
      <div className="prep-note bad" data-notice="emergency"><p><strong>{t.prep.emergencyH}</strong> {x.emergency}</p></div>

      {a.done ? (
        <section className="card">
          <h2 ref={head} tabIndex={-1}>{x.doneH}</h2>
          <p><NameIn text={x.done(who)} /></p>
          <AddToCalendar visit={visit} />
          <a className="btn primary" href={link('appointments', visit.id)}>{t.prep.back}</a>
        </section>
      ) : (
        <Card>
          <form className="form" noValidate onSubmit={next}>
            <div className="form-head">
              <h2 ref={head} tabIndex={-1}><span className="step-of">{x.step(a.step + 1, 5)}</span><br />{x.steps[a.step]}</h2>
              <div className="step-bar" aria-hidden="true">{x.steps.map((s, i) => <span key={s} className={i <= a.step ? 'on' : undefined} />)}</div>
              {a.step < 4 && <p className="muted small">{x.required}</p>}
            </div>
            <div key={a.step} className="fade-in form-body">
              {a.step === 0 && <>
                <div className="part"><h3>{x.contactShort}</h3>
                <dl className="facts on-record">
                  <div><dt>{r.phone}</dt><dd>{p.phone}</dd></div>
                  <div><dt>{r.address}</dt><dd>{p.address}</dd></div>
                  <div><dt>{x.email}</dt><dd>{p.email}</dd></div>
                </dl>
                <Choice name="contact" error={why('contact')} legend={x.contactQ} value={a.contact} options={same} onPick={v => set({ contact: v })} />
                <Reveal>{a.contact === 'change' && note('contactNote', x.whatChanged)}</Reveal></div>
                <div className="part"><h3>{x.planShort}</h3>
                <dl className="facts on-record">
                  <div><dt>{t.billing.plan}</dt><dd><Terms text={p.plan} /></dd></div>
                  <div><dt>{t.billing.memberId}</dt><dd>{p.memberId}</dd></div>
                </dl>
                <Choice name="plan" error={why('plan')} legend={x.planQ} value={a.plan} options={same} onPick={v => set({ plan: v })} />
                <Reveal>{a.plan === 'change' && note('planNote', x.whatChanged)}</Reveal></div>
                <div className="part"><h3>{t.needs.title}</h3>
                <p>{needs.length ? <Terms text={needs.join(' · ')} /> : t.needs.none}</p>
                <p className="small"><a href={link('choices', 'needs')}>{t.needs.change}</a></p></div>
              </>}
              {a.step === 1 && <>
                <div className="part"><h3>{t.take.parts.medications}</h3>
                <p>{data.medications.length ? x.medsLead : x.noMeds}</p>
                <p className="note">{x.dontStop}</p>
                {data.medications.map(m => (
                  <Choice key={m.id} name={`med-${m.id}`} error={why(`med-${m.id}`)} legend={<><Terms text={td(m.name)} />, <Terms text={td(m.dose)} /></>} value={a.meds[m.id]}
                    options={[['yes', x.taking], ['no', x.notTaking], ['unsure', x.unsure]]} onPick={v => set({ meds: { ...a.meds, [m.id]: v } })} />
                ))}
                {note('otherMeds', x.otherMeds)}
                <p>{t.meds.goTo(pharmacy.name)} <a href={link('choices', 'pharmacy')}>{t.meds.changePharmacy}</a></p></div>
                <div className="part"><h3>{r.allergies}</h3>
                {data.summary.allergies.length ? <ul className="on-record">{data.summary.allergies.map(g => <li key={g.name}>{td(g.name)}: {td(g.reaction)}</li>)}</ul> : <p>{r.noAllergies}</p>}
                <Choice name="allergies" error={why('allergies')} legend={x.allergyQ} value={a.allergies} options={same} onPick={v => set({ allergies: v })} />
                <Reveal>{a.allergies === 'change' && note('allergyNote', x.whatChanged)}</Reveal></div>
              </>}
              {a.step === 2 && <div className="part">
                <Choice name="hospital" error={why('hospital')} legend={x.hospital} value={a.hospital} options={yesNo} onPick={v => set({ hospital: v })} />
                <Choice name="sick" error={why('sick')} legend={x.sick} value={a.sick} options={yesNo} onPick={v => set({ sick: v })} />
                <Choice name="ride" error={why('ride')} legend={x.ride} value={a.ride} options={yesNo} onPick={v => set({ ride: v })} />
                <label className="ask">{x.topic} <span className="muted">{x.topicHint}</span>
                  <textarea ref={topic} name="topic" rows={3} maxLength={MAX} value={a.topic} onChange={e => { setWarn(false); set({ topic: cleanText(e.target.value, MAX) }) }} />
                </label>
                {warn && kind && (
                  <UrgentNotice kind={kind} body={kind === 'crisis' ? x.crisisBody : x.urgentBody}>
                    <div className="row">
                      <button type="button" className="btn ghost sm" onClick={() => { setWarn(false); topic.current?.focus() }}>{t.prep.change}</button>
                      <button type="button" className="btn ghost sm" onClick={() => { setOkText(a.topic); setWarn(false); set({ step: 3 }) }}>{x.notNow}</button>
                    </div>
                  </UrgentNotice>
                )}
              </div>}
              {a.step === 3 && <div className="part">
                <p className="note"><strong>{x.formSample}</strong> <NameIn text={x.formText(who)} /></p>
                <label className="checkline"><input type="checkbox" name="agree" aria-invalid={bad('agree')} aria-describedby={bad('agree') && 'agree-error'} checked={a.agree} onChange={e => set({ agree: e.target.checked })} /><span>{x.agree}</span></label>
                <FieldError field="agree" text={why('agree')} />
                <label>{x.sign}
                  <input name="sign" aria-invalid={bad('sign')} aria-describedby={bad('sign') && 'sign-error'} autoComplete="off" maxLength={80} value={a.sign} onChange={e => set({ sign: cleanText(e.target.value, 80) })} />
                </label>
                <FieldError field="sign" text={bad('sign') && x.signAs(persona.user.name)} />
              </div>}
              {a.step === 4 && <>
                <p>{x.reviewLead}</p>
                <dl className="facts review">
                  {row(x.contactShort, said(a.contact, a.contactNote), 0, a.contact === 'ok' ? [p.phone, p.address, p.email] : undefined)}
                  {row(x.planShort, said(a.plan, a.planNote), 0, a.plan === 'ok' ? [p.plan, `${t.billing.memberId}: ${p.memberId}`] : undefined)}
                  {data.medications.map(m => row(td(m.name), { yes: x.taking, no: x.notTaking, unsure: x.unsure }[a.meds[m.id] ?? 'unsure'], 1))}
                  <div><dt>{t.needs.title}</dt><dd>{needs.length ? <Terms text={needs.join(' · ')} /> : t.needs.none}</dd></div>
                  {a.otherMeds.trim() && row(x.otherShort, a.otherMeds, 1)}
                  {row(r.allergies, said(a.allergies, a.allergyNote), 1, a.allergies === 'ok' ? (data.summary.allergies.length ? data.summary.allergies.map(g => `${td(g.name)}: ${td(g.reaction)}`) : [r.noAllergies]) : undefined)}
                  {row(x.hospital, a.hospital === 'yes' ? x.yes : x.no, 2)}
                  {row(x.sick, a.sick === 'yes' ? x.yes : x.no, 2)}
                  {row(x.ride, a.ride === 'yes' ? x.yes : x.no, 2)}
                  {a.topic.trim() && row(x.topicShort, a.topic, 2)}
                  {row(x.signShort, <NameIn text={persona.user.name} />, 3)}
                </dl>
              </>}
            </div>
            <ErrorLinks title={x.missing} errors={missing} attempt={attempt} />
            <div className="row form-end">
              <button className="btn primary">{a.step === 4 ? x.send : x.next}</button>
              {a.step > 0 && <button type="button" className="btn ghost" onClick={() => { setWarn(false); set({ step: a.step - 1 }) }}>{x.back}</button>}
            </div>
            <p className="muted small">{x.kept}</p>
          </form>
        </Card>
      )}
    </div>
  )
}
