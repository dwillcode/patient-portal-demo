import { GuideSwitch, SignInGuide, WithStop } from '../guide/Guide'
import { TryCard } from '../components/TryCard'
import { personToTry } from '../tries'
import { Avatar } from '../components/Avatar'
import { Reveal } from '../components/Reveal'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useConfig } from '../config/live'
import { SiteNotices } from '../components/SiteNotices'
import { SignInHelp } from '../components/Reach'
import { effective, useChoices } from '../choices'
import { personaById, personas, records, type Persona } from '../data/households'
import { audit } from '../security/audit'
import { codesMatch, MAX_ATTEMPTS, newCode } from '../security/mfa'
import { maskTail } from '../security/mask'
import { useT } from '../i18n'
import { ThemePicker } from '../components/ThemePicker'
import { LanguagePicker } from '../components/LanguagePicker'

export function SignIn({ onSignedIn, notice }: { onSignedIn: (personaId: string) => void; notice?: string }) {
  const { t, td, lang, setLang } = useT()
  const { practice: clinic, features } = useConfig()
  // Spanish was turned off: anyone mid-visit keeps it, a new sign-in starts in English.
  useEffect(() => { if (!features.spanish && lang === 'es') setLang('en') }, [features.spanish, lang, setLang])
  const x = t.signIn
  const choices = useChoices()
  const [personaId, setPersonaId] = useState<Persona['id']>(personas[0].id)
  const user = personaById(personaId).user
  const [step, setStep] = useState<'start' | 'code'>('start')
  const [code, setCode] = useState('')
  const [entry, setEntry] = useState('')
  const [attempts, setAttempts] = useState(0)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const locked = attempts >= MAX_ATTEMPTS

  useEffect(() => { if (step === 'code') input.current?.focus() }, [step])
  useEffect(() => { document.title = `${step === 'code' ? t.meta.codeTitle : t.meta.signInTitle} · ${t.meta.appName}` }, [step, lang, t])

  const start = (id: Persona['id']) => {
    setPersonaId(id)
    audit.record(personaById(id).user.id, 'SIGN_IN_STARTED', 'session')
    setCode(newCode()); setEntry(''); setAttempts(0); setError(''); setStep('code')
  }

  // A "Try it yourself" link has already picked the person. The visitor still signs in.
  useEffect(() => { const id = personToTry(); if (id) start(id) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  /** Things to try, without any that the practice turned off or that need a record this person can't open now. */
  const tries = ({ id, access }: Persona) => id === 'caregiver' && access.length < 2 ? [] : x.tries[id].filter((_, i) => !(id === 'single' && i === 0 && !features.checkIn) && !(id === 'caregiver' && i === 1 && !features.booking) && !(id === 'coparent' && !features.booking))

  /** Back to the people, with focus on the one that was picked. */
  const back = () => { setStep('start'); setTimeout(() => document.querySelector<HTMLElement>(`[data-persona="${personaId}"]`)?.focus(), 0) }

  const verify = async (e: FormEvent) => {
    e.preventDefault()
    if (locked || busy) return
    setBusy(true)
    await new Promise(r => setTimeout(r, 350)) // stands in for the server round trip
    if (codesMatch(entry, code)) {
      await audit.record(user.id, 'MFA_SUCCESS', 'session')
      onSignedIn(personaId)
      return
    }
    const n = attempts + 1
    setAttempts(n)
    setBusy(false)
    setEntry('')
    if (n >= MAX_ATTEMPTS) {
      audit.record(user.id, 'MFA_LOCKED', 'session')
      setError(x.locked)
    } else {
      audit.record(user.id, 'MFA_FAILED', 'session')
      setError(x.noMatch(MAX_ATTEMPTS - n))
    }
  }

  return (
    <main className="signin">
      <div className="signin-panel">
        <div className="signin-top">
          <p className="signin-name"><strong>{x.demoName}</strong></p>
          <LanguagePicker /><ThemePicker label={t.settings.theme} names={t.settings.themes} />
        </div>
        <SiteNotices />
        <TryCard />
        {notice && <p className="notice" role="status">{notice}</p>}

        {step === 'start' ? (
          <>
            <div className="signin-intro">
              <WithStop id="accounts"><h1>{x.title}</h1></WithStop>
              <p className="lead">{x.lead(clinic.name)}</p>
              <p><strong>{x.demoOnly}</strong> {x.demoNote}</p>
              <h2 id="how-h">{x.howH}</h2>
              <ol className="how" aria-labelledby="how-h">
                {x.how.map(([title, body]) => <li key={title}><strong>{title}</strong><span>{body}</span></li>)}
              </ol>
            </div>
            <section aria-labelledby="who-h">
              <h2 id="who-h">{x.choose}</h2>
              <ul className="people" role="list">
                {personas.map(a => effective(a, choices)).map(p => (
                  <li key={p.id} className="card person-card">
                    <div className="person-top">
                      <Avatar recordId={p.access[0].recordId} size={64} decorative />
                      <div><h3>{p.user.name}</h3><span className="badge info">{td(p.title)}</span></div>
                    </div>
                    <p>{td(p.summary)}</p>
                    {tries(p).length > 0 && <>
                      <p className="try-h">{x.tryH}</p>
                      <ul className="try">{tries(p).map(i => <li key={i}>{i}</li>)}</ul>
                    </>}
                    <p className="muted small">{p.access.length > 1 ? x.canOpen(p.access.length, p.access.map(a => records[a.recordId].patient.preferred).join(', ')) : x.ownOnly}</p>
                    <button type="button" className="btn primary wide" data-persona={p.id} onClick={() => start(p.id)}>{x.continueAs(p.user.name)}</button>
                  </li>
                ))}
              </ul>
            </section>
            <section className="card signin-tour" aria-labelledby="tour-h">
              <h2 id="tour-h">{x.tourH}</h2>
              <GuideSwitch signIn />
            </section>
            <SignInGuide />
          </>
        ) : (
          <form className="card code-card" onSubmit={verify} noValidate>
            <div className="person-top">
              <Avatar recordId={personaById(personaId).access[0].recordId} size={64} decorative />
              <div><p className="muted small">{x.signingIn(user.name)}</p><h1>{x.codeTitle}</h1></div>
            </div>
            <p className="lead">{x.sentTo(maskTail(user.phone, 4).slice(-4))}</p>
            <div className="code-demo" role="note">
              <span>{x.demoText}</span>
              <strong className="mono">{code}</strong>
            </div>
            <label htmlFor="otp">{x.codeLabel}</label>
            <input
              id="otp" ref={input} className="otp mono" inputMode="numeric" autoComplete="one-time-code"
              maxLength={6} pattern="[0-9]{6}" value={entry} disabled={locked}
              onChange={e => setEntry(e.target.value.replace(/\D/g, '').slice(0, 6))}
              aria-invalid={!!error} aria-describedby={error ? 'otp-err' : undefined}
            />
            <Reveal>{error && <p id="otp-err" className="error" role="alert">{error}</p>}</Reveal>
            {locked ? (
              <button type="button" className="btn primary wide" onClick={() => start(personaId)}>{x.newCode}</button>
            ) : (
              <button className="btn primary wide" disabled={entry.length !== 6 || busy}>{busy ? x.checking : x.verify}</button>
            )}
            <button type="button" className="btn ghost wide" onClick={back}>{x.back}</button>
          </form>
        )}
        <SignInHelp />
      </div>
    </main>
  )
}
