import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { NameIn } from '../components/PersonLink'
import { Reveal } from '../components/Reveal'
import { Terms, TermScope } from '../components/Terms'
import { useT } from '../i18n'
import { cx } from '../lib'
import { link } from '../nav'
import { closeStop, endGuide, leaveSignIn, openStop, rewind, setWaiting, shrink, startGuide, useGuide } from './guide'
import { RATES, useNarrator } from './narrator'
import { PARTS, REPO, sentences, STOPS, TOUR_IDS, TOURS, type StopId } from './stops'
import { personaById } from '../data/households'

const button = (id: StopId) => document.querySelector<HTMLElement>(`[data-stop="${id}"]`)

/** The button beside a part of the page: its number in the open tour, or a plus if it isn't in that tour. Nothing at all while the guide is off. */
export function StopButton({ id }: { id: StopId }) {
  const { on, stop, tour } = useGuide()
  const { t, lang } = useT()
  if (!on) return null
  const n = TOURS[tour].indexOf(id) + 1, name = STOPS[id].title[lang]
  return <button type="button" className={cx('stop', stop === id && 'on')} data-stop={id} aria-label={n ? t.guide.stop(n, name) : t.guide.extra(name)} aria-current={stop === id || undefined} onClick={() => openStop(id)}>{n || '+'}</button>
}
/** A heading with its stop beside it, not inside it, so the heading's name stays the same. The wrapper is always there, so turning the guide on or off never rebuilds the heading and loses focus. */
export function WithStop({ id, children }: { id?: StopId; children: ReactNode }) {
  const { on } = useGuide()
  return id ? <div className={on ? 'with-stop' : 'as-is'}>{children}<StopButton id={id} /></div> : children
}

/** Turns the guide on and off, on the sign-in page and "How it was built". The same button does both, so focus stays put. */
export function GuideSwitch({ signIn }: { signIn?: boolean }) {
  const { on, tour, stop, place } = useGuide()
  const { t } = useT()
  const x = t.guide
  const [pick, setPick] = useState(tour)
  const next = STOPS[stop && stop !== 'accounts' ? stop : place]
  // On the sign-in page nothing opens yet, so choosing a tour is enough. Elsewhere there's a button to start it.
  const choose = (
    <fieldset className="tour-pick">
      <legend>{x.which}</legend>
      {TOUR_IDS.map(k => (
        <div key={k} className="choice">
          <label><input type="radio" name="tour" value={k} checked={(signIn ? tour : pick) === k} aria-describedby={`tour-${k}`} onChange={() => (signIn ? startGuide(k) : setPick(k))} /><span>{x.tours[k]}</span></label>
          <p id={`tour-${k}`} className="muted small">{x.toursAbout[k]}</p>
        </div>
      ))}
    </fieldset>
  )
  return (
    <div className="guide-switch">
      {!signIn && choose}
      <div className="row">
        {on && !signIn && <button type="button" className="btn ghost" onClick={() => startGuide(pick)}>{x.start}</button>}
        <button key="switch" type="button" className={cx('btn ghost', signIn && 'wide')} aria-describedby="guide-about" onClick={() => (on ? endGuide() : startGuide(signIn ? undefined : pick))}>{on ? x.off : x.take}</button>
      </div>
      <p id="guide-about" className="muted small" aria-live="polite">{on ? (signIn ? x.afterSignIn(personaById(next.account).user.name) : x.isOn) : x.about}</p>
      {signIn && <Reveal>{on && choose}</Reveal>}
    </div>
  )
}

/** The panel at the bottom of the screen. The page scrolls clear of it. */
export function GuidePanel({ warning, onListening, account }: { /** The sign-out warning is up. */ warning: boolean; onListening: () => void; /** Which demo account is signed in. */ account: string }) {
  const { stop } = useGuide()
  // Signing out ends this page: the next visitor starts from the first stop.
  useEffect(() => { leaveSignIn(); return rewind }, [])
  return <Reveal pop>{stop && stop !== 'accounts' && <Panel key="guide" id={stop} warning={warning} onListening={onListening} account={account} />}</Reveal>
}
/** On the sign-in page there's one stop, and the tour itself waits for someone to sign in. */
export function SignInGuide() {
  const { stop } = useGuide()
  useEffect(() => leaveSignIn, [])
  return <Reveal pop>{stop === 'accounts' && <Panel key="guide" id="accounts" warning={false} onListening={() => {}} />}</Reveal>
}

function Panel({ id, warning, onListening, account }: { id: StopId; warning: boolean; onListening: () => void; account?: string }) {
  const { small, visit, tour, place } = useGuide()
  const { t, lang, tag } = useT()
  const x = t.guide, s = STOPS[id], stops = TOURS[tour], n = stops.indexOf(id)
  // Names link to their pages, which exist only after signing in.
  const Words = account ? NameIn : Terms
  const [missing, setMissing] = useState(false)
  const [proof, setProof] = useState(false)
  const box = useRef<HTMLElement>(null), title = useRef<HTMLHeadingElement>(null)
  const parts = PARTS.map(k => ({ k, lines: sentences(s.say[lang][k]) }))
  const voice = useNarrator(parts.flatMap(p => p.lines), tag)
  // Once someone has pressed Play, Next keeps playing. Until then every stop opens in silence.
  const listening = useRef(false)

  // Opens the stop's page if it isn't on this one, brings the stop into view, then moves focus to the title here.
  useEffect(() => {
    let tries = 0, timer = 0
    voice.reset(); setProof(false); setMissing(false)
    if (!button(id) && s.page !== 'signin') location.hash = link(s.page, s.item, s.own && account ? personaById(account).access[0].recordId : undefined)
    const arrive = () => {
      const el = button(id)
      if (!el && ++tries < 20) { timer = window.setTimeout(arrive, 50); return }
      setMissing(!el); setWaiting(!el)
      // By its heading, so both are in view. With very large text the button can still land behind the panel; then it goes first.
      ;(el?.closest('.with-stop') ?? el)?.scrollIntoView?.({ block: 'start' })
      if (el && box.current && el.getBoundingClientRect().bottom > box.current.getBoundingClientRect().top) el.scrollIntoView?.({ block: 'start' })
      title.current?.focus({ preventScroll: true })
      if (listening.current) voice.play(0)
    }
    timer = window.setTimeout(arrive, 0)
    return () => window.clearTimeout(timer)
  }, [id, visit]) // eslint-disable-line react-hooks/exhaustive-deps

  // New language, new words: stop, and start over when asked.
  const spoke = useRef(lang)
  useEffect(() => { if (spoke.current !== lang) { spoke.current = lang; listening.current = false; voice.reset() } }, [lang]) // eslint-disable-line react-hooks/exhaustive-deps

  // Listening counts as being here. If the sign-out warning is up anyway, the voice makes room for it.
  const alive = useRef(onListening); alive.current = onListening
  useEffect(() => {
    if (!voice.playing) return
    alive.current()
    const i = window.setInterval(() => alive.current(), 10_000)
    return () => window.clearInterval(i)
  }, [voice.playing])
  useEffect(() => { if (warning) voice.pause() }, [warning]) // eslint-disable-line react-hooks/exhaustive-deps

  // Room at the bottom of the page, and for pop-up messages, as tall as the panel is now.
  useEffect(() => {
    const root = document.documentElement.style
    const size = () => root.setProperty('--guide', `${box.current?.offsetHeight ?? 0}px`)
    size()
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(size)
    if (box.current) ro?.observe(box.current)
    return () => { ro?.disconnect(); root.removeProperty('--guide') }
  }, [])

  const close = () => {
    const back = button(id) ?? document.getElementById('page-title')
    closeStop()
    back?.focus({ preventScroll: true })
  }
  // Escape on an open definition closes only that.
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as HTMLElement).matches('.term-btn[aria-expanded=true]')) { e.preventDefault(); close() } }
  const toggle = () => { if (voice.playing) { listening.current = false; voice.pause() } else { listening.current = true; voice.play() } }
  let line = -1

  return (
    <section ref={box} className={cx('guide no-print', small && 'small')} aria-labelledby="guide-title" inert={warning || undefined} onKeyDown={keys}>
      <div className="guide-top">
        <div>
          <p className="guide-where">{n < 0 ? x.extraWhere(s.page === 'signin' ? x.signInPage : t.routes[s.page]) : x.where(n + 1, stops.length, s.page === 'signin' ? x.signInPage : t.routes[s.page], x.tours[tour])}</p>
          <h2 id="guide-title" ref={title} tabIndex={-1}>{s.title[lang]}</h2>
        </div>
        <div className="row">
          <button type="button" className="btn ghost sm" aria-expanded={!small} aria-controls="guide-body" onClick={() => shrink(!small)}>{small ? x.bigger : x.smaller}</button>
          <button type="button" className="btn ghost sm" onClick={close}>{x.close}</button>
        </div>
      </div>
      <div id="guide-body" hidden={small}>
        {/* Can be scrolled by keyboard when the words don't fit. */}
        <div className="guide-words" key={id} tabIndex={0} role="group" aria-label={x.words}>
          {missing && <p className="note"><Words text={s.account === account ? x.turnedOff : `${x.missing(personaById(s.account).user.name)} ${s.why ? `${s.why[lang]} ` : ''}${x.readOn}`} /></p>}
          <TermScope>{parts.map(p => (
            <p key={p.k}>{p.k !== 'what' && <strong>{x.parts[p.k]} </strong>}{p.lines.map(l => {
              const now = ++line === voice.at && voice.playing
              return <span key={l}><span className={now ? 'said-now' : undefined}><Words text={l} /></span> </span>
            })}</p>
          ))}</TermScope>
          <div className="guide-more">
            {voice.can ? <label className="guide-speed">{x.speed} <select name="guide-speed" value={voice.rate} onChange={e => voice.setRate(Number(e.target.value))}>{RATES.map(r => <option key={r} value={r}>{r}x</option>)}</select></label> : <span className="muted small">{x.noVoice}</span>}
            <button type="button" className="btn ghost sm" aria-expanded={proof} aria-controls="guide-proof" onClick={() => setProof(p => !p)}>{x.proof}</button>
            <button type="button" className="link-btn" onClick={() => { (document.getElementById('page-title') ?? document.querySelector<HTMLElement>('.guide-switch .btn'))?.focus({ preventScroll: true }); endGuide() }}>{x.off}</button>
          </div>
          {n === stops.length - 1 && <div className="guide-more" role="group" aria-labelledby="more-tours"><strong id="more-tours">{x.more}</strong>{TOUR_IDS.filter(k => k !== tour).map(k => <button key={k} type="button" className="btn ghost sm" onClick={() => startGuide(k)}>{x.tours[k]}</button>)}</div>}
          <div id="guide-proof"><Reveal>{proof && (
            <ul className="guide-proof">{(['code', 'test', 'doc'] as const).map(k => <li key={k}><a href={REPO + s.proof[k]} target="_blank" rel="noreferrer">{x.proofs[k]}<span className="sr"> {x.newTab}</span></a> <span className="muted small">{s.proof[k]}</span></li>)}</ul>
          )}</Reveal></div>
        </div>
      </div>
      <div className="guide-bar">
        {voice.can && <button type="button" className="btn primary sm" onClick={toggle}>{voice.playing ? x.pause : voice.at ? x.resume : x.play}</button>}
        {n < 0 ? account && <button type="button" className="btn ghost sm" onClick={() => openStop(place)}>{x.back}</button> : <>
          {n > 0 && <button type="button" className="btn ghost sm" onClick={() => openStop(stops[n - 1])}>{x.previous}</button>}
          {n < stops.length - 1 ? <button type="button" className="btn ghost sm" onClick={() => openStop(stops[n + 1])}>{x.next}</button> : <button type="button" className="btn ghost sm" onClick={close}>{x.finish}</button>}
        </>}
      </div>
    </section>
  )
}
