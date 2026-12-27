import { useEffect, useRef, useState, type FormEvent } from 'react'
import { clinic } from '../data/patient'
import { personaById, personas, records } from '../data/households'
import { audit } from '../security/audit'
import { codesMatch, MAX_ATTEMPTS, newCode } from '../security/mfa'
import { maskTail } from '../security/mask'

export function SignIn({ onSignedIn, notice }: { onSignedIn: (personaId: string) => void; notice?: string }) {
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
  useEffect(() => { document.title = `${step === 'code' ? 'Enter your code' : 'Sign in'} · Patient portal demo` }, [step])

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
      setError('Too many wrong codes. For your security, sign-in is paused. Start again to get a new code.')
    } else {
      audit.record(user.id, 'MFA_FAILED', 'session')
      setError(`That code didn't match. ${MAX_ATTEMPTS - n} ${MAX_ATTEMPTS - n === 1 ? 'try' : 'tries'} left.`)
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
        <p className="art-cap">{clinic.name}<br /><span>Patient portal</span></p>
      </div>

      <div className="signin-panel">
        <div className="demo-note" role="note">
          <strong>Demo only.</strong> Everyone and everything here is made up. Please don't enter real health information.
        </div>
        {notice && <p className="notice" role="status">{notice}</p>}

        {step === 'start' ? (
          <>
            <h1>Sign in to your health record</h1>
            <p className="lead">See your visits, results, medications and bills, and message your care team.</p>
            <fieldset className="personas">
              <legend>Choose a demo account</legend>
              {personas.map(p => (
                <label key={p.id} className="persona">
                  <input type="radio" name="persona" value={p.id} checked={personaId === p.id} onChange={() => setPersonaId(p.id)} />
                  <span>
                    <strong>{p.user.name}</strong> <span className="badge info">{p.title}</span>
                    <span className="persona-sum">{p.summary}</span>
                    <span className="persona-recs muted small">
                      {p.access.length > 1 ? `Can open ${p.access.length} records: ${p.access.map(a => records[a.recordId].patient.preferred).join(', ')}` : 'Own record only'} · <span className="mono">{p.user.username}</span>
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
            <button className="btn primary wide" onClick={start}>Continue as {user.name}</button>
            <p className="fine">Next you'll confirm a one-time code, the second step every real sign-in would need.</p>
          </>
        ) : (
          <form onSubmit={verify} noValidate>
            <h1>Enter your 6-digit code</h1>
            <p className="lead">We sent a code to the phone ending in {maskTail(user.phone, 4).slice(-4)}.</p>
            <div className="code-demo" role="note">
              <span>Demo text message</span>
              <strong className="mono">{code}</strong>
            </div>
            <label htmlFor="otp">One-time code</label>
            <input
              id="otp" ref={input} className="otp mono" inputMode="numeric" autoComplete="one-time-code"
              maxLength={6} pattern="[0-9]{6}" value={entry} disabled={locked}
              onChange={e => setEntry(e.target.value.replace(/\D/g, '').slice(0, 6))}
              aria-invalid={!!error} aria-describedby={error ? 'otp-err' : undefined}
            />
            {error && <p id="otp-err" className="error" role="alert">{error}</p>}
            {locked ? (
              <button type="button" className="btn primary wide" onClick={start}>Send a new code</button>
            ) : (
              <button className="btn primary wide" disabled={entry.length !== 6 || busy}>{busy ? 'Checking…' : 'Verify and sign in'}</button>
            )}
            <button type="button" className="btn ghost wide" onClick={() => setStep('start')}>Back</button>
          </form>
        )}
      </div>
    </main>
  )
}
