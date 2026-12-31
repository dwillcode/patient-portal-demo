import { BackToTop } from './components/Jump'
import { useStickyBars } from './sticky'
import { GuidePanel, StickerSwitch } from './guide/Guide'
import { TryCard } from './components/TryCard'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { getConfig, useConfig } from './config/live'
import { SiteNotices } from './components/SiteNotices'
import { canOpen, personaById, records, type Persona } from './data/households'
import { audit } from './security/audit'
import { useIdleTimeout } from './security/idle'
import { closeVault, openVault } from './security/vault'
import { PortalProvider, usePortal } from './store'
import { LanguageProvider, tr, useT } from './i18n'
import { LanguagePicker } from './components/LanguagePicker'
import { ThemePicker } from './components/ThemePicker'
import { ReachFooter } from './components/Reach'
import { Helper } from './views/Helper'
import { applyPrefs, defaultPrefs } from './prefs'
import { SignIn } from './views/SignIn'
import { Home } from './views/Home'
import { Appointments } from './views/Appointments'
import { Messages } from './views/Messages'
import { CareTeam } from './views/CareTeam'
import { Results } from './views/Results'
import { Medications } from './views/Medications'
import { Billing } from './views/Billing'
import { Record } from './views/Record'
import { Choices } from './views/Choices'
import { Settings } from './views/Settings'
import { Security } from './views/Security'
import { Asl } from './views/Asl'
import { Glossary } from './views/Glossary'
import { About } from './views/About'
import { cx, fmtDate } from './lib'
import { Menu, type MenuPage } from './components/Menu'
import { Avatar } from './components/Avatar'
import { NameIn, PersonLink } from './components/PersonLink'
import { Reveal, RevealList } from './components/Reveal'
import { ClinicContact } from './components/ui'
import { link, parseHash, type Loc } from './nav'

/** `label` is the English name, kept for tests and as a fallback; the UI reads the active language. */
export const routes = [
  { id: 'home', label: 'Home', icon: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', View: Home },
  { id: 'appointments', label: 'Appointments', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', View: Appointments },
  { id: 'messages', label: 'Messages', icon: 'M4 5h16v11H9l-5 4z', View: Messages },
  { id: 'care-team', label: 'Care Team', icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6M18 14.4c2.1.8 3.5 2.8 3.5 5.6', View: CareTeam },
  { id: 'results', label: 'Test results', icon: 'M9 3h6M10 3v6L5 19a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-5-10V3M7 15h10', View: Results },
  { id: 'medications', label: 'Medications', icon: 'M7 17L17 7a3.5 3.5 0 0 0-5-5L2 12a3.5 3.5 0 0 0 5 5zM7 7l5 5', View: Medications },
  { id: 'billing', label: 'Billing', icon: 'M3 6h18v12H3zM3 10h18M7 15h4', View: Billing },
  { id: 'record', label: 'Health summary', icon: 'M6 3h9l4 4v14H6zM9 12h6M9 16h6M12 9v6', View: Record },
  { id: 'choices', label: 'Your choices', icon: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', View: Choices },
  { id: 'settings', label: 'Settings', icon: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 13a7.6 7.6 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.4 7.4 0 0 0-1.7-1L15 3.5h-4l-.3 2.5a7.4 7.4 0 0 0-1.7 1l-2.4-1-2 3.4L4.6 11a7.6 7.6 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.4 7.4 0 0 0 1.7 1l.3 2.5h4l.3-2.5a7.4 7.4 0 0 0 1.7-1l2.4 1 2-3.4z', View: Settings },
  { id: 'security', label: 'Security & privacy', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4', View: Security },
  { id: 'helper', label: 'Portal helper', icon: 'M4 5h16v11H9l-5 4zM9.8 8.6a2.2 2.2 0 1 1 3.2 2c-.7.4-1 .8-1 1.4M12 14v.2', View: Helper },
  { id: 'asl', label: 'ASL videos', icon: 'M3 6h12v12H3zM15 10.5l6-3.5v10l-6-3.5M7.5 9.5v5l4-2.5z', View: Asl },
  { id: 'glossary', label: 'Glossary', icon: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6', View: Glossary },
  { id: 'about', label: 'How it was built', icon: 'M12 8v5M12 16v.5M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', View: About },
] as const

export type RouteId = (typeof routes)[number]['id']
const isRoute = (h: string): h is RouteId => routes.some(r => r.id === h)
const readHash = (): RouteId => { const h = parseHash().route; return isRoute(h) ? h : 'home' }

/** Which feature an address needs, if the practice has it turned off. */
const turnedOff = (l: Loc): 'billing' | 'prep' | 'checkin' | 'share' | 'pay' | 'video' | 'outside' | 'readings' | 'helper' | null => {
  const { features } = getConfig()
  if (l.route === 'billing' && !features.billing) return 'billing'
  if (l.route === 'helper' && !features.helper) return 'helper'
  if (l.route === 'appointments' && l.item.startsWith('checkin-') && !features.checkIn) return 'checkin'
  if (l.route === 'billing' && l.item === 'pay' && !features.payments) return 'pay'
  if (l.route === 'appointments' && l.item.startsWith('video-') && !features.video) return 'video'
  if (l.route === 'record' && l.item === 'outside' && !features.outside) return 'outside'
  if (l.route === 'record' && l.item === 'readings' && !features.readings) return 'readings'
  if (l.route === 'record' && l.item === 'share' && !features.sharing) return 'share'
  return l.route === 'appointments' && l.item.startsWith('prep-') && !features.visitPrep ? 'prep' : null
}

export function go(id: RouteId) { location.hash = id }

const MENU_PAGES: MenuPage[] = routes.map(({ id, icon }) => ({ id, icon }))

/**
 * Record switcher. A native select can't show photos, so this is a disclosure
 * button with a list of buttons: each shows the person's photo, name, date of
 * birth and relationship, so two people with the same name can't be mixed up.
 * Date of birth is shown in full here on purpose; see SECURITY.md.
 */
function RecordSwitcher() {
  const { persona, recordId, chooseRecord, unreadBy } = usePortal()
  const { t, td } = useT()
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
  const pick = (id: string) => { setOpen(false); if (id === recordId) toggle.current?.focus(); else chooseRecord(id) }

  return (
    <div className="switcher" ref={wrap} onKeyDown={keys}>
      <button ref={toggle} className="sw-toggle" aria-expanded={open} aria-controls="record-list" onClick={() => setOpen(o => !o)}>
        <Avatar recordId={recordId} size={40} decorative />
        <span className="sw-cur"><span className="sr">{t.switcher.recordOpen}</span><strong>{cur.name}</strong><span className="small">{t.switcher.born(fmtDate(cur.dob))}</span></span>
        <span className="sr">{t.switcher.change}</span>
        <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <Reveal pop>{open && (
        <div className="sw-panel" id="record-list">
          <p className="sw-title" id="record-list-title">{t.switcher.title}</p>
          <ul aria-labelledby="record-list-title">
            {persona.access.map(a => {
              const pt = records[a.recordId].patient
              const n = unreadBy[a.recordId]
              return (
                <li key={a.recordId}>
                  <button className="sw-option" data-record={a.recordId} aria-current={a.recordId === recordId ? 'true' : undefined} onClick={() => pick(a.recordId)}>
                    <Avatar recordId={a.recordId} size={64} decorative />
                    <span className="sw-text">
                      <strong>{pt.name}</strong>
                      <span>{t.dob(fmtDate(pt.dob))} · {td(a.label)}</span>
                      {(a.level === 'limited' || n > 0) && <span className="small">{[a.level === 'limited' && t.switcher.limited, n > 0 && t.switcher.newMessages(n)].filter(Boolean).join(' · ')}</span>}
                    </span>
                    {a.recordId === recordId && <span className="badge good">{t.switcher.open}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}</Reveal>
    </div>
  )
}

/** A line under the top bar that says plainly whose record this is and on what authority. */
function WhoseRecord() {
  const { access, data, self, persona } = usePortal()
  const { t, td } = useT()
  if (self && persona.access.length < 2) return null
  const caregiver = access.relation === 'caregiver'
  return (
    <section className={cx('whose', !self && 'proxy', access.level === 'limited' && 'limited')} aria-label={t.whose.aria}>
      <Avatar recordId={data.patient.id} size={64} decorative />
      <div>
      {self ? (
        <p>{t.whose.own(<PersonLink recordId={data.patient.id} />, fmtDate(data.patient.dob))}</p>
      ) : (
        <>
          <p>{t.whose.other(<PersonLink recordId={data.patient.id} />, fmtDate(data.patient.dob), td(access.label), caregiver,
            access.grantedBy && caregiver ? { by: <NameIn text={access.grantedBy} />, on: fmtDate(access.grantedOn!) } : undefined)}</p>
          {access.level === 'limited' && <p className="small">{t.whose.limited} <NameIn text={td(access.limitNote)} /></p>}
        </>
      )}
      </div>
    </section>
  )
}

function Restricted({ label }: { label: string }) {
  const { access, data } = usePortal()
  const { t, td } = useT()
  return (
    <>
      <header className="page-head"><div><h1 tabIndex={-1} id="page-title">{label}</h1></div></header>
      <section className="card">
        <h2><NameIn text={t.restricted.title(data.patient.preferred)} /></h2>
        <p><NameIn text={access.limitNote ? td(access.limitNote) : t.choices.choseNot(data.patient.preferred)} /></p>
        <p className="muted"><NameIn text={t.restricted.body(data.patient.preferred)} /></p>
        <ClinicContact />
      </section>
    </>
  )
}

const NAV_KEY = 'ppd.nav'
function useNavCollapsed() {
  const [collapsed, set] = useState(() => { try { return sessionStorage.getItem(NAV_KEY) === 'collapsed' } catch { return false } })
  const toggle = () => set(c => { const n = !c; try { sessionStorage.setItem(NAV_KEY, n ? 'collapsed' : 'open') } catch { /* storage blocked */ } return n })
  return [collapsed, toggle] as const
}

function Portal({ onSignOut }: { onSignOut: (reason: 'user' | 'timeout') => void }) {
  const { log, toasts, toast, timeoutMin, unreadBy, recordId, persona, access, canSee, switchRecord } = usePortal()
  const { practice } = useConfig()
  const { t, lang } = useT()
  const [route, setRoute] = useState<RouteId>(() => (turnedOff(parseHash()) ? 'home' : readHash()))
  const [loc, setLoc] = useState(() => { const l = parseHash(); return turnedOff(l) ? { ...l, route: 'home', item: '' } : l })
  const now = useRef({ loc, recordId })
  now.current = { loc, recordId }
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, toggleCollapsed] = useNavCollapsed()
  const modalRef = useRef<HTMLDivElement>(null)
  const sideRef = useRef<HTMLElement>(null), menuRef = useRef<HTMLButtonElement>(null)
  useStickyBars('.topbar', '.bar-session', '.side-top', '.util')
  // The menu can be taller than the screen: scroll it, not the page, so the current page's link is in view.
  useEffect(() => {
    const side = sideRef.current, on = side?.querySelector<HTMLElement>('.nav-item.on')
    if (!side || !on) return
    const s = side.getBoundingClientRect(), r = on.getBoundingClientRect()
    if (r.bottom > s.bottom - 12 || r.top < s.top) side.scrollTop += r.top - s.top - s.height / 2
  }, [route])
  // Escape closes the menu on small screens and goes back to its button. In the search box it clears the words first.
  const closeMenu = (e: KeyboardEvent) => { if (e.key === 'Escape' && menuOpen && !e.defaultPrevented) { setMenuOpen(false); menuRef.current?.focus() } }
  const unread = unreadBy[recordId] ?? 0
  const totalUnread = Object.values(unreadBy).reduce((a, b) => a + b, 0)

  useEffect(() => {
    // A link to a feature the practice turned off opens Home and says so. Someone already
    // on that page when it was turned off keeps it until they leave, so no work is lost.
    const on = () => {
      let next = parseHash()
      const off = turnedOff(next), was = now.current
      const staying = off && off === turnedOff(was.loc) && (!next.forRec || next.forRec === was.recordId)
      if (off && !staying) {
        next = { route: 'home', item: '', forRec: next.forRec }
        try { history.replaceState(null, '', location.pathname + location.search + link('home', '', next.forRec)) } catch { /* ignore */ }
        toast(tr().site.off(getConfig().practice.phone))
      }
      setRoute(isRoute(next.route) ? next.route : 'home'); setLoc(next)
    }
    if (turnedOff(parseHash())) on()
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // A link with ?for= opens another record first; switchRecord ignores any record this account can't open.
  const pending = !!loc.forRec && loc.forRec !== recordId && persona.access.some(a => a.recordId === loc.forRec)
  useEffect(() => { if (pending) switchRecord(loc.forRec) }, [pending, loc.forRec]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (pending) return
    if (canSee(route)) log('VIEW', route)
    setMenuOpen(false)
    // A deep link puts focus on its item (the page does that); otherwise focus goes to the page title.
    if (loc.item && document.querySelector(`[data-item="${loc.item}"]`)) return
    document.getElementById('page-title')?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [route, recordId, loc.item, pending]) // eslint-disable-line react-hooks/exhaustive-deps

  const idle = useIdleTimeout({
    timeoutMs: timeoutMin * 60_000, warnMs: 30_000, enabled: true,
    onTimeout: () => onSignOut('timeout'),
  })

  // Visual alerts: the tab title shows unread messages and the timeout warning, so nothing relies on sound.
  useEffect(() => {
    const page = t.routes[route]
    document.title = idle.warning
      ? `${t.shell.warningTitle} · ${t.meta.appName}`
      : `${totalUnread ? t.shell.unreadTitle(totalUnread) : ''}${t.meta.title(page, records[recordId].patient.name)}`
  }, [route, recordId, lang, idle.warning, totalUnread, t])

  const mins = Math.max(0, Math.floor(idle.remaining / 60000))
  const secs = Math.max(0, Math.floor((idle.remaining % 60000) / 1000))
  const { View } = routes.find(r => r.id === route)!
  const label = t.routes[route]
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
    <div className={cx('shell', collapsed && 'nav-collapsed')}>
      <a href="#main" className="skip" onClick={e => { e.preventDefault(); document.getElementById('page-title')?.focus() }}>{t.shell.skip}</a>
      {/* Above everything else on every page and every screen size, and it stays there. */}
      <section className="util" aria-label={t.shell.utilities} inert={idle.warning || undefined}>
        <LanguagePicker onChange={() => { log('LANGUAGE_CHANGED', 'settings'); toast(tr().lang.changed) }} />
        <ThemePicker label={t.settings.theme} names={t.settings.themes} />
        <StickerSwitch say={toast} />
      </section>
      <aside className="side" ref={sideRef} onKeyDown={closeMenu} inert={idle.warning || undefined}>
        <div className="side-top">
          <div className="brand">
            <svg viewBox="0 0 24 24" className="brand-mark" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" /></svg>
            <div className="brand-text"><strong>{practice.name}</strong><span>{t.meta.portal}</span></div>
          </div>
          <button ref={menuRef} className="btn sm menu-btn" aria-expanded={menuOpen} aria-controls="portal-nav" onClick={() => setMenuOpen(o => !o)}>{menuOpen ? t.shell.closeMenu : t.shell.menu}</button>
          <button className="nav-toggle" aria-expanded={!collapsed} aria-controls="portal-nav" aria-label={collapsed ? t.shell.expand : t.shell.collapse} title={collapsed ? t.shell.expand : t.shell.collapse} onClick={toggleCollapsed}>
            <svg viewBox="0 0 24 24" className="icon" aria-hidden="true"><path d={collapsed ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'} /></svg>
          </button>
        </div>
        <Menu pages={MENU_PAGES} route={route} unread={unread} open={menuOpen} collapsed={collapsed} onExpand={() => { if (collapsed) toggleCollapsed() }} />
        <p className="side-note">{t.shell.sideNote}</p>
      </aside>

      <div className="main-col" inert={idle.warning || undefined}>
        <header className="topbar">
          <div className="bar-prefs">
            <span className="who-top">
              <Avatar recordId={persona.access[0].recordId} size={32} decorative />
              <span>{t.shell.signedInAs} <strong><PersonLink recordId={persona.access[0].recordId} /></strong></span>
            </span>
          </div>
          {/* The part that stays when a narrow header scrolls: whose record is open, the time left, and the way out. */}
          <div className="bar-session">
            <RecordSwitcher />
            <span className="timer" title={t.shell.sessionEnds}>
              <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d="M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" /></svg>
              <span className="sr">{t.shell.autoSignOut}</span>
              <span className="mono">{mins}:{String(secs).padStart(2, '0')}</span>
            </span>
            <button className="btn ghost sm" onClick={() => onSignOut('user')}>{t.shell.signOut}</button>
          </div>
        </header>
        <SiteNotices linked />
        <TryCard signedIn />
        <WhoseRecord />
        <main id="main" className="content" key={recordId}>{pending ? null : canOpen(access, route) ? <View key={loc.item} /> : <Restricted label={label} />}</main>
        <ReachFooter route={route} item={loc.item} />
      </div>
      <BackToTop hidden={idle.warning} />
      <GuidePanel warning={idle.warning} onListening={idle.extend} account={persona.id} />

      <Reveal pop>{idle.warning && (
        <div className="modal-back" role="presentation">
          <div className="modal alert-flash" role="alertdialog" aria-modal="true" aria-labelledby="to-title" aria-describedby="to-body" ref={modalRef} onKeyDown={trap}>
            <h2 id="to-title">{t.shell.stillThere}</h2>
            <p id="to-body">{t.shell.timeoutBody(secs)}</p>
            <div className="row">
              <button className="btn primary" autoFocus onClick={stay}>{t.shell.stay}</button>
              <button className="btn ghost" onClick={() => onSignOut('user')}>{t.shell.signOutNow}</button>
            </div>
          </div>
        </div>
      )}</Reveal>

      <div className="toasts" role="status" aria-live="polite">
        <RevealList>{toasts.map(x => <div key={x.id} className="toast">{x.text}</div>)}</RevealList>
      </div>
    </div>
  )
}

function Root() {
  const [persona, setPersona] = useState<Persona | null>(null)
  const [notice, setNotice] = useState<'' | 'user' | 'timeout'>('')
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
    applyPrefs(defaultPrefs()) // display settings belong to the account, so the sign-in page starts plain
    setPersona(null)
    setEpoch(e => e + 1) // remount the portal so no PHI stays in React state
    setNotice(reason)
    try { history.replaceState(null, '', location.pathname + location.search) } catch { location.hash = '' }
  }, [])

  // The practice's colour set. High contrast still wins over it.
  const { practice: { palette } } = useConfig()
  useLayoutEffect(() => { document.documentElement.dataset.palette = palette }, [palette])

  const t = useT().t
  return persona
    ? <PortalProvider key={epoch} persona={persona}><Portal onSignOut={signOut} /></PortalProvider>
    : <SignIn onSignedIn={signIn} notice={notice === 'timeout' ? t.shell.timedOut : notice === 'user' ? t.shell.signedOut : ''} />
}

export default function App() {
  return <LanguageProvider><Root /></LanguageProvider>
}
