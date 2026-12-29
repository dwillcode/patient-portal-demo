import { GuideSwitch, SignInGuide, WithStop } from '../guide/Guide'
import { Reveal } from '../components/Reveal'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useConfig } from '../config/live'
import { SiteNotices } from '../components/SiteNotices'
import { SignInHelp } from '../components/Reach'
import { effective, useChoices } from '../choices'
import { personaById, personas, records } from '../data/households'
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
  const choices = useChoices()
  const [personaId, setPersonaId] = useState<string>(personas[0].id)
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

  const start = () => {
    audit.record(user.id, 'SIGN_IN_STARTED', 'session')
    setCode(newCode()); setEntry(''); setAttempts(0); setError(''); setStep('code')
  }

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
      setError(t.signIn.locked)
    } else {
      audit.record(user.id, 'MFA_FAILED', 'session')
      setError(t.signIn.noMatch(MAX_ATTEMPTS - n))
    }
  }

  return (
    <main className="signin">
      <div className="signin-art" aria-hidden="true">
        <svg viewBox="0 0 400 400" className="art">
          <circle cx="200" cy="200" r="150" className="ring" />
          <circle cx="200" cy="200" r="104" className="ring2" />
          <rect x="170" y="112" width="60" height="176" rx="14" className="cross" />
          <rect x="112" y="170" width="176" height="60" rx="14" className="cross" />
          <path d="M150 200h28l12-26 20 52 12-26h28" className="pulse" />
          <rect x="250" y="250" width="70" height="78" rx="12" className="lock" />
          <path d="M265 252v-18a20 20 0 0 1 40 0v18" className="shackle" />
          <circle cx="285" cy="286" r="8" className="keyhole" />
        </svg>
        <p className="art-cap">{clinic.name}<br /><span>{t.meta.portal}</span></p>
      </div>

      <div className="signin-panel">
        <SiteNotices />
        <div className="signin-top"><LanguagePicker /><ThemePicker label={t.settings.theme} names={t.settings.themes} /></div>
        <div className="demo-note" role="note">
          <strong>{t.signIn.demoOnly}</strong> {t.signIn.demoNote}
        </div>
        {notice && <p className="notice" role="status">{notice}</p>}

        {step === 'start' ? (
          <>
            <WithStop id="accounts"><h1>{t.signIn.title}</h1></WithStop>
            <p className="lead">{t.signIn.lead}</p>
            <fieldset className="personas">
              <legend>{t.signIn.choose}</legend>
              {personas.map(a => effective(a, choices)).map(p => (
                <label key={p.id} className="persona">
                  <input type="radio" name="persona" value={p.id} checked={personaId === p.id} onChange={() => setPersonaId(p.id)} />
                  <span>
                    <strong>{p.user.name}</strong> <span className="badge info">{td(p.title)}</span>
                    <span className="persona-sum">{td(p.summary)}</span>
                    <span className="persona-recs muted small">
                      {p.access.length > 1 ? t.signIn.canOpen(p.access.length, p.access.map(a => records[a.recordId].patient.preferred).join(', ')) : t.signIn.ownOnly} · <span className="mono">{p.user.username}</span>
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            <button className="btn primary wide" onClick={start}>{t.signIn.continueAs(user.name)}</button>
            <p className="fine">{t.signIn.next}</p>
            <GuideSwitch signIn />
            <SignInGuide />
          </>
        ) : (
          <form onSubmit={verify} noValidate>
            <h1>{t.signIn.codeTitle}</h1>
            <p className="lead">{t.signIn.sentTo(maskTail(user.phone, 4).slice(-4))}</p>
            <div className="code-demo" role="note">
              <span>{t.signIn.demoText}</span>
              <strong className="mono">{code}</strong>
            </div>
            <label htmlFor="otp">{t.signIn.codeLabel}</label>
            <input
              id="otp" ref={input} className="otp mono" inputMode="numeric" autoComplete="one-time-code"
              maxLength={6} pattern="[0-9]{6}" value={entry} disabled={locked}
              onChange={e => setEntry(e.target.value.replace(/\D/g, '').slice(0, 6))}
              aria-invalid={!!error} aria-describedby={error ? 'otp-err' : undefined}
            />
            <Reveal>{error && <p id="otp-err" className="error" role="alert">{error}</p>}</Reveal>
            {locked ? (
              <button type="button" className="btn primary wide" onClick={start}>{t.signIn.newCode}</button>
            ) : (
              <button className="btn primary wide" disabled={entry.length !== 6 || busy}>{busy ? t.signIn.checking : t.signIn.verify}</button>
            )}
            <button type="button" className="btn ghost wide" onClick={() => setStep('start')}>{t.signIn.back}</button>
          </form>
        )}
        <SignInHelp />
      </div>
    </main>
  )
}
