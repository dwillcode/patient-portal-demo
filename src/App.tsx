import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { clinic } from './data/patient'
import { personaById, records, type Persona } from './data/households'
import { audit } from './security/audit'
import { useIdleTimeout } from './security/idle'
import { closeVault, openVault } from './security/vault'
import { PortalProvider, usePortal } from './store'
import { SignIn } from './views/SignIn'
import { Home } from './views/Home'
import { Appointments } from './views/Appointments'
import { Messages } from './views/Messages'
import { Results } from './views/Results'
import { Medications } from './views/Medications'
import { Billing } from './views/Billing'
import { Record } from './views/Record'
import { Security } from './views/Security'
import { About } from './views/About'
import { cx, fmtDate } from './lib'
import { Avatar } from './components/Avatar'

export const routes = [
  { id: 'home', label: 'Home', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', View: Home },
  { id: 'appointments', label: 'Appointments', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', View: Appointments },
  { id: 'messages', label: 'Messages', icon: 'M4 5h16v11H9l-5 4z', View: Messages },
  { id: 'results', label: 'Test results', icon: 'M9 3h6M10 3v6L5 19a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-5-10V3M7 15h10', View: Results },
  { id: 'medications', label: 'Medications', icon: 'M7 17L17 7a3.5 3.5 0 0 0-5-5L2 12a3.5 3.5 0 0 0 5 5zM7 7l5 5', View: Medications },
  { id: 'billing', label: 'Billing', icon: 'M3 6h18v12H3zM3 10h18M7 15h4', View: Billing },
  { id: 'record', label: 'Health summary', icon: 'M6 3h9l4 4v14H6zM9 12h6M9 16h6M12 9v6', View: Record },
  { id: 'security', label: 'Security & privacy', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4', View: Security },
  { id: 'about', label: 'How it was built', icon: 'M12 8v5M12 16v.5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', View: About },
] as const

export type RouteId = (typeof routes)[number]['id']
const isRoute = (h: string): h is RouteId => routes.some(r => r.id === h)
const readHash = (): RouteId => { const h = location.hash.slice(1); return isRoute(h) ? h : 'home' }

export function go(id: RouteId) { location.hash = id }

function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d={d} /></svg>
}

/**
 * Record switcher. A native select can't show photos, so this is a disclosure
 * button with a list of buttons: each shows the person's photo, name, date of
 * birth and relationship, so two people with the same name can't be mixed up.
 * Date of birth is shown in full here on purpose; see SECURITY.md.
 */
function RecordSwitcher() {
  const { persona, recordId, switchRecord, unreadBy } = usePortal()
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    wrap.current?.querySelector<HTMLButtonElement>('.sw-option[aria-current="true"]')?.focus()
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  if (persona.access.length < 2) return null
  const cur = records[recordId].patient
  const options = () => [...(wrap.current?.querySelectorAll<HTMLButtonElement>('.sw-option') ?? [])]
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); setOpen(false); toggle.current?.focus(); return }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const list = options(), i = list.indexOf(document.activeElement as HTMLButtonElement)
    list[(i + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
  }
  const pick = (id: string) => { setOpen(false); if (id === recordId) toggle.current?.focus(); else switchRecord(id) }

  return (
    <div className="switcher" ref={wrap} onKeyDown={keys}>
      <button ref={toggle} className="sw-toggle" aria-expanded={open} aria-controls="record-list" onClick={() => setOpen(o => !o)}>
        <Avatar recordId={recordId} size={30} decorative />
        <span className="sw-cur"><span className="sr">Record open: </span><strong>{cur.name}</strong><span className="small">DOB {fmtDate(cur.dob)}</span></span>
        <span className="sr">. Change record</span>
        <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open && (
        <div className="sw-panel" id="record-list">
          <p className="sw-title" id="record-list-title">Records you can open</p>
          <ul aria-labelledby="record-list-title">
            {persona.access.map(a => {
              const pt = records[a.recordId].patient
              const n = unreadBy[a.recordId]
              return (
                <li key={a.recordId}>
                  <button className="sw-option" data-record={a.recordId} aria-current={a.recordId === recordId ? 'true' : undefined} onClick={() => pick(a.recordId)}>
                    <Avatar recordId={a.recordId} size={44} decorative />
                    <span className="sw-text">
                      <strong>{pt.name}</strong>
                      <span>DOB {fmtDate(pt.dob)} · {a.label}</span>
                      {(a.level === 'limited' || n > 0) && <span className="small">{[a.level === 'limited' && 'Limited access', n > 0 && `${n} new message${n > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}</span>}
                    </span>
                    {a.recordId === recordId && <span className="badge good">Open</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

/** A line under the top bar that says plainly whose record this is and on what authority. */
function WhoseRecord() {
  const { access, data, self, persona } = usePortal()
  if (self && persona.access.length < 2) return null
  return (
    <section className={cx('whose', !self && 'proxy', access.level === 'limited' && 'limited')} aria-label="Whose record is open">
      <Avatar recordId={data.patient.id} size={40} decorative />
      <div>
      {self ? (
        <p>You're viewing <strong>your own record</strong> ({data.patient.name}, DOB {fmtDate(data.patient.dob)}).</p>
      ) : (
        <>
          <p>You're viewing <strong>{data.patient.name}'s record</strong> (DOB {fmtDate(data.patient.dob)}, {access.label.toLowerCase()}) with {access.relation === 'caregiver' ? 'caregiver' : 'parent or guardian'} access{access.grantedBy && access.relation === 'caregiver' ? `, granted by ${access.grantedBy} on ${fmtDate(access.grantedOn!)}` : ''}.</p>
          {access.level === 'limited' && <p className="small">Limited access. {access.limitNote}</p>}
        </>
      )}
      </div>
    </section>
  )
}

function Restricted({ label }: { label: string }) {
  const { access, data } = usePortal()
  return (
    <>
      <header className="page-head"><div><h1 tabIndex={-1} id="page-title">{label}</h1></div></header>
      <section className="card">
        <h2>This part of {data.patient.preferred}'s record is private</h2>
        <p>{access.limitNote}</p>
        <p className="muted">{data.patient.preferred} can see it with their own account. For anything urgent, call the clinic.</p>
      </section>
    </>
  )
}

function Portal({ onSignOut }: { onSignOut: (reason: 'user' | 'timeout') => void }) {
  const { log, toasts, timeoutMin, unreadBy, recordId, persona, canSee } = usePortal()
  const [route, setRoute] = useState<RouteId>(readHash)
  const [menuOpen, setMenuOpen] = useState(false)
  const modalRef = useRef<HTMLDivElement>(null)
  const unread = unreadBy[recordId] ?? 0

  useEffect(() => {
    const on = () => setRoute(readHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    if (canSee(route)) log('VIEW', route)
    setMenuOpen(false)
    document.title = `${routes.find(r => r.id === route)!.label} · ${records[recordId].patient.name} · Patient portal demo`
    document.getElementById('page-title')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [route, recordId]) // eslint-disable-line react-hooks/exhaustive-deps

  const idle = useIdleTimeout({
    timeoutMs: timeoutMin * 60_000, warnMs: 30_000, enabled: true,
    onTimeout: () => onSignOut('timeout'),
  })
  const mins = Math.max(0, Math.floor(idle.remaining / 60000))
  const secs = Math.max(0, Math.floor((idle.remaining % 60000) / 1000))
  const { View, label } = routes.find(r => r.id === route)!
  const stay = () => { idle.extend(); log('SESSION_EXTENDED', 'session') }

  // Keep keyboard focus inside the timeout dialog while it's open (WCAG 2.1.2 / 2.4.3).
  const trap = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); stay(); return }
    if (e.key !== 'Tab') return
    const items = modalRef.current?.querySelectorAll<HTMLElement>('button')
    if (!items?.length) return
    const first = items[0], last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }

  return (
    <div className="shell">
      <a href="#main" className="skip" onClick={e => { e.preventDefault(); document.getElementById('page-title')?.focus() }}>Skip to content</a>
      <aside className="side" inert={idle.warning || undefined}>
        <div className="side-top">
          <div className="brand">
            <svg viewBox="0 0 24 24" className="brand-mark" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /></svg>
            <div><strong>{clinic.name}</strong><span>Patient portal</span></div>
          </div>
          <button className="btn sm menu-btn" aria-expanded={menuOpen} aria-controls="portal-nav" onClick={() => setMenuOpen(o => !o)}>{menuOpen ? 'Close menu' : 'Menu'}</button>
        </div>
        <nav aria-label="Portal sections" className={cx('nav', menuOpen && 'open')} id="portal-nav">
          {routes.filter(r => canSee(r.id)).map(r => (
            <a key={r.id} href={`#${r.id}`} className={cx('nav-item', route === r.id && 'on')} aria-current={route === r.id ? 'page' : undefined}>
              <Icon d={r.icon} /> <span>{r.label}</span>
              {r.id === 'messages' && unread > 0 && <span className="count"><span aria-hidden="true">{unread}</span><span className="sr">, {unread} unread</span></span>}
            </a>
          ))}
        </nav>
        <p className="side-note">Demo with synthetic data. No real patient information.</p>
      </aside>

      <div className="main-col" inert={idle.warning || undefined}>
        <header className="topbar">
          <span className="demo-pill">Demo</span>
          <span className="who-top">Signed in as <strong>{persona.user.name}</strong></span>
          <RecordSwitcher />
          <span className="timer" title="Session ends after inactivity">
            <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" /></svg>
            <span className="sr">Automatic sign-out in </span>
            <span className="mono">{mins}:{String(secs).padStart(2, '0')}</span>
          </span>
          <button className="btn ghost sm" onClick={() => onSignOut('user')}>Sign out</button>
        </header>
        <WhoseRecord />
        <main id="main" className="content" key={recordId}>{canSee(route) ? <View /> : <Restricted label={label} />}</main>
      </div>

      {idle.warning && (
        <div className="modal-back" role="presentation">
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="to-title" aria-describedby="to-body" ref={modalRef} onKeyDown={trap}>
            <h2 id="to-title">Are you still there?</h2>
            <p id="to-body">For your privacy, you'll be signed out in <strong>{secs} seconds</strong> because there's been no activity.</p>
            <div className="row">
              <button className="btn primary" autoFocus onClick={stay}>Stay signed in</button>
              <button className="btn ghost" onClick={() => onSignOut('user')}>Sign out now</button>
            </div>
          </div>
        </div>
      )}

      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(t => <div key={t.id} className="toast">{t.text}</div>)}
      </div>
    </div>
  )
}

export default function App() {
  const [persona, setPersona] = useState<Persona | null>(null)
  const [notice, setNotice] = useState('')
  const [epoch, setEpoch] = useState(0)
  const personaRef = useRef<Persona | null>(null)
  personaRef.current = persona

  const signIn = useCallback(async (personaId: string) => {
    await openVault()
    setNotice('')
    setPersona(personaById(personaId))
  }, [])

  const signOut = useCallback(async (reason: 'user' | 'timeout') => {
    await audit.record(personaRef.current?.user.id ?? 'unknown', reason === 'timeout' ? 'SESSION_TIMEOUT' : 'SIGN_OUT', 'session')
    closeVault()
    setPersona(null)
    setEpoch(e => e + 1) // remount the portal so no PHI stays in React state
    setNotice(reason === 'timeout' ? 'You were signed out after a period of inactivity.' : 'You have signed out.')
    document.title = 'Sign in · Patient portal demo'
    try { history.replaceState(null, '', location.pathname + location.search) } catch { location.hash = '' }
  }, [])

  return persona
    ? <PortalProvider key={epoch} persona={persona}><Portal onSignOut={signOut} /></PortalProvider>
    : <SignIn onSignedIn={signIn} notice={notice} />
}
