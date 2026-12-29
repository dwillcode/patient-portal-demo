import { useStickyBars } from '../sticky'
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { check } from '../config/schema'
import { ThemePicker } from '../components/ThemePicker'
import { Reveal } from '../components/Reveal'
import { useIdleTimeout } from '../security/idle'
import { codesMatch, MAX_ATTEMPTS, newCode } from '../security/mfa'
import { changes } from './changes'
import { AlwaysOn, Features, History, Notices, Practice, Review } from './screens'
import { staff, type Staff } from './staff'
import { useAdmin } from './store'

const TIMEOUT = 15 * 60_000, WARN = 60_000
const pages = [
  { id: 'practice', label: 'Practice details', View: Practice },
  { id: 'features', label: 'Features', View: Features },
  { id: 'notices', label: 'Notices', View: Notices },
  { id: 'review', label: 'Review and publish', View: Review },
  { id: 'history', label: 'History', View: History },
  { id: 'always-on', label: 'Always on', View: AlwaysOn },
] as const
const themePicker = <ThemePicker label="Theme" names={{ auto: 'Auto', light: 'Light', dark: 'Dark' }} />
const readPage = () => pages.find(p => p.id === location.hash.slice(1)) ?? pages[0]

function DemoNote() {
  return (
    <p className="demo-note" role="note">
      <strong>Demo only.</strong> The staff are made up, and anyone can open this page. Changes stay in this browser and never reach anyone else.
    </p>
  )
}

function SignIn({ onDone, notice }: { onDone: (s: Staff) => void; notice: string }) {
  const [who, setWho] = useState(staff[0])
  const [code, setCode] = useState('')
  const [entry, setEntry] = useState('')
  const [tries, setTries] = useState(0)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const locked = tries >= MAX_ATTEMPTS
  useEffect(() => { document.title = `${code ? 'Enter your code' : 'Staff sign-in'} · Portal settings demo` }, [code])
  useEffect(() => { if (code) input.current?.focus() }, [code])
  const start = () => { setCode(newCode()); setEntry(''); setTries(0); setError('') }
  const verify = (e: FormEvent) => {
    e.preventDefault()
    if (locked) return
    if (codesMatch(entry, code)) { onDone(who); return }
    const left = MAX_ATTEMPTS - tries - 1
    setTries(tries + 1); setEntry('')
    setError(left ? `That code didn't match. ${left} ${left === 1 ? 'try' : 'tries'} left.` : 'Too many tries. Get a new code to continue.')
  }
  return (
    <main className="admin-signin">
      {themePicker}
      <DemoNote />
      {notice && <p className="notice" role="status">{notice}</p>}
      {!code ? (
        <>
          <h1>Portal settings</h1>
          <p className="lead">For practice staff. Choose a demo account.</p>
          <fieldset className="personas">
            <legend>Staff account</legend>
            {staff.map(s => (
              <label key={s.id} className="persona">
                <input type="radio" name="staff" value={s.id} checked={who.id === s.id} onChange={() => setWho(s)} />
                <span><span><strong>{s.name}</strong> <span className="badge info">{s.role}</span></span><span className="persona-sum">{s.can}</span></span>
              </label>
            ))}
          </fieldset>
          <button className="btn primary wide" onClick={start}>Continue as {who.name}</button>
          <p className="fine"><a href="../">Go to the patient portal</a></p>
        </>
      ) : (
        <form onSubmit={verify} noValidate>
          <h1>Enter your code</h1>
          <div className="code-demo" role="note"><span>Demo code, shown here instead of sent by text</span><strong className="mono">{code}</strong></div>
          <label htmlFor="otp">6-digit code</label>
          <input id="otp" ref={input} className="otp mono" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={entry} disabled={locked}
            onChange={e => setEntry(e.target.value.replace(/\D/g, ''))} aria-invalid={!!error} aria-describedby={error ? 'otp-err' : undefined} />
          <Reveal>{error && <p id="otp-err" className="error" role="alert">{error}</p>}</Reveal>
          {locked ? <button type="button" className="btn primary wide" onClick={start}>Get a new code</button>
            : <button className="btn primary wide" disabled={entry.length !== 6}>Sign in</button>}
          <button type="button" className="btn ghost wide" onClick={() => { setCode(''); setError('') }}>Back</button>
        </form>
      )}
    </main>
  )
}

function Shell({ user, onSignOut }: { user: Staff; onSignOut: (timedOut: boolean) => void }) {
  const { published, draft } = useAdmin()
  const [page, setPage] = useState(readPage)
  const modal = useRef<HTMLDivElement>(null)
  const count = draft ? changes(published, draft.config).length : 0
  const problems = draft ? check(draft.config).length : 0
  useStickyBars('.admin-top', '.admin-top')
  const idle = useIdleTimeout({ timeoutMs: TIMEOUT, warnMs: WARN, enabled: true, onTimeout: () => onSignOut(true) })

  useEffect(() => {
    const on = () => setPage(readPage())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { document.getElementById('page-title')?.focus({ preventScroll: true }); window.scrollTo(0, 0) }, [page])
  useEffect(() => { document.title = idle.warning ? 'Still there? · Portal settings demo' : `${page.label} · Portal settings demo` }, [page, idle.warning])

  const trap = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); idle.extend(); return }
    if (e.key !== 'Tab') return
    const b = [...(modal.current?.querySelectorAll('button') ?? [])]
    const next = b[(b.indexOf(document.activeElement as HTMLButtonElement) + (e.shiftKey ? b.length - 1 : 1)) % b.length]
    e.preventDefault(); next?.focus()
  }
  const { View } = page
  return (
    <div className="admin">
      <a href="#main" className="skip" onClick={e => { e.preventDefault(); document.getElementById('page-title')?.focus() }}>Skip to main content</a>
      <header className="admin-top" inert={idle.warning || undefined}>
        <p className="admin-brand"><strong>{published.practice.name}</strong><span>Portal settings</span></p>
        <p className="admin-user">Signed in as <strong>{user.name}</strong> <span className="badge">{user.role}</span></p>
        {themePicker}
        <button className="btn sm" onClick={() => onSignOut(false)}>Sign out</button>
      </header>
      <div className="admin-body" inert={idle.warning || undefined}>
        <nav aria-label="Settings" className="admin-nav">
          {pages.map(p => (
            <a key={p.id} href={`#${p.id}`} aria-current={p.id === page.id ? 'page' : undefined}>
              {p.label}{p.id === 'review' && count > 0 && <span className="count"><span aria-hidden="true">{count}</span><span className="sr">, {count} {count === 1 ? 'change' : 'changes'} not live</span></span>}
            </a>
          ))}
        </nav>
        <main id="main" className="admin-main">
          <DemoNote />
          <Reveal>{draft && draft.status === 'submitted' && page.id !== 'review' && <p className="prep-note info">These changes are waiting for approval. Changing anything takes them back to a draft.</p>}</Reveal>
          <View user={user} />
        </main>
      </div>
      <footer className="admin-bar" inert={idle.warning || undefined}>
        <p role="status">
          {!draft ? 'No unpublished changes.' : <><strong>{count} {count === 1 ? 'change' : 'changes'} not live.</strong> {problems ? `${problems} ${problems === 1 ? 'problem' : 'problems'} to fix.` : draft.status === 'submitted' ? 'Waiting for approval.' : 'Saved as a draft.'}</>}
        </p>
        <div className="row">
          {draft && !problems && <a className="btn ghost sm" href="../?preview=1" target="_blank" rel="noopener">Preview<span className="sr"> the portal with these changes, opens a new tab</span></a>}
          {page.id !== 'review' && draft && <a className="btn primary sm" href="#review">Review</a>}
        </div>
      </footer>
      <Reveal pop>{idle.warning && (
        <div className="modal-back" role="presentation">
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="to-title" aria-describedby="to-body" ref={modal} onKeyDown={trap}>
            <h2 id="to-title">Still there?</h2>
            <p id="to-body">You'll be signed out in {Math.max(0, Math.ceil(idle.remaining / 1000))} seconds. Your draft is saved.</p>
            <div className="row"><button className="btn primary" autoFocus onClick={idle.extend}>Stay signed in</button><button className="btn ghost" onClick={() => onSignOut(false)}>Sign out</button></div>
          </div>
        </div>
      )}</Reveal>
    </div>
  )
}

export default function AdminApp() {
  const [user, setUser] = useState<Staff | null>(null)
  const [notice, setNotice] = useState('')
  const out = useCallback((timedOut: boolean) => { setUser(null); setNotice(timedOut ? 'You were signed out because there was no activity. Your draft is saved.' : 'You signed out.') }, [])
  return user ? <Shell user={user} onSignOut={out} /> : <SignIn onDone={setUser} notice={notice} />
}
