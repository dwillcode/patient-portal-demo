import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import { NameIn } from '../components/PersonLink'
import { Reveal } from '../components/Reveal'
import { Terms, TermScope } from '../components/Terms'
import { useT } from '../i18n'
import { cx } from '../lib'
import { link } from '../nav'
import { closeStop, endGuide, leaveSignIn, openStop, rewind, setWaiting, showStickers, startGuide, useGuide } from './guide'
import { Clip } from './Clip'
import { RATES, useNarrator } from './narrator'
import { PARTS, REPO, sentences, STOPS, TOUR_IDS, TOURS, type StopId } from './stops'
import { personaById } from '../data/households'

const button = (id: StopId) => document.querySelector<HTMLElement>(`[data-stop="${id}"]`)

/** Set while focus goes back to a sticker on its own, so closing a popup doesn't open the tip in its place. */
let quiet = false
/**
 * A sticker floating over the corner of the part it's about. It takes no room,
 * so turning the guide on moves nothing. Its number is its place in the open
 * tour, or a plus if it isn't in that tour. Pointing at it or tabbing to it
 * shows a short tip; choosing it opens the popup. Nothing at all while the
 * guide is off.
 */
export function StopButton({ id }: { id: StopId }) {
  const { on, stop, tour } = useGuide()
  const { t, lang } = useT()
  const [tip, setTip] = useState(false)
  const note = useRef<HTMLSpanElement>(null)
  // Keeps the tip inside the window.
  useLayoutEffect(() => {
    const el = note.current
    if (!tip || !el) return
    el.style.left = '0px'
    const r = el.getBoundingClientRect(), wide = document.documentElement.clientWidth
    el.style.left = `${Math.min(0, wide - 12 - r.right) + Math.max(0, 12 - r.left)}px`
  }, [tip])
  if (!on) return null
  const n = TOURS[tour].indexOf(id) + 1, name = STOPS[id].title[lang], open = stop === id
  const show = tip && !open
  return (
    <span className="stop-spot no-print" onPointerEnter={e => { if (e.pointerType === 'mouse') setTip(true) }} onPointerLeave={() => setTip(false)} onKeyDown={e => { if (e.key === 'Escape' && show) { e.preventDefault(); e.stopPropagation(); setTip(false) } }}>
      <button type="button" className={cx('stop', open && 'on')} data-stop={id} aria-label={n ? t.guide.stop(n, name) : t.guide.extra(name)} aria-expanded={open} aria-describedby={`tip-${id}`}
        onFocus={e => { if (!quiet && e.currentTarget.matches(':focus-visible')) setTip(true) }} onBlur={() => setTip(false)} onClick={() => { setTip(false); openStop(id) }}><span>{n || '+'}</span></button>
      <span ref={note} role="tooltip" id={`tip-${id}`} className="stop-tip" hidden={!show}><strong>{name}</strong> {STOPS[id].say[lang].what}</span>
    </span>
  )
}
/** A heading with its sticker after it, not inside it, so the heading's name stays the same. The wrapper is the same box with the guide on or off. */
export function WithStop({ id, children }: { id?: StopId; children: ReactNode }) {
  const { on, stop } = useGuide()
  return id ? <div className={cx('with-stop', on && stop === id && 'is-open')}>{children}<StopButton id={id} /></div> : children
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

/** Shows the stickers on the page that's open, from the top of every page, so nobody has to leave to find them. */
export function StickerSwitch({ say }: { say: (text: string) => void }) {
  const { on } = useGuide()
  const { t } = useT()
  const flip = () => {
    if (on) { endGuide(); say(t.guide.stickersOff); return }
    showStickers()
    window.setTimeout(() => say(t.guide.stickersOn(document.querySelectorAll('[data-stop]').length)), 0)
  }
  return <button type="button" className="btn ghost sm sticker-switch" aria-label={t.guide.stickerName} aria-pressed={on} onClick={flip}><span className="sticker-dot" aria-hidden="true" />{t.guide.sticker}</button>
}
/** Room at the bottom of the page, and for pop-up messages, as tall as the panel is now. */
export function useRoom(box: RefObject<HTMLElement | null>, open = true) {
  useEffect(() => {
    if (!open) return
    const root = document.documentElement.style
    const size = () => root.setProperty('--guide', `${box.current?.offsetHeight ?? 0}px`)
    size()
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(size)
    if (box.current) ro?.observe(box.current)
    return () => { ro?.disconnect(); root.removeProperty('--guide') }
  }, [box, open])
}

/** The popup beside the open sticker. */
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
  const { visit, tour, place } = useGuide()
  const { t, lang, tag } = useT()
  const x = t.guide, s = STOPS[id], stops = TOURS[tour], n = stops.indexOf(id)
  // Names link to their pages, which exist only after signing in.
  const Words = account ? NameIn : Terms
  const [missing, setMissing] = useState(false)
  const [proof, setProof] = useState(false), [more, setMore] = useState(false)
  const box = useRef<HTMLElement>(null), title = useRef<HTMLHeadingElement>(null)
  const parts = PARTS.map(k => ({ k, lines: sentences(s.say[lang][k]) }))
  const voice = useNarrator(parts.flatMap(p => p.lines), tag)
  // Once someone has pressed Listen, Next keeps reading. Until then every stop opens in silence.
  const listening = useRef(false)

  // Going to another page leaves the popup's sticker behind, so the popup closes too.
  const here = useRef(false)
  useEffect(() => {
    let timer = 0
    const left = () => { timer = window.setTimeout(() => { if (here.current && !button(id)) closeStop() }, 60) }
    window.addEventListener('hashchange', left)
    return () => { window.clearTimeout(timer); window.removeEventListener('hashchange', left) }
  }, [id])

  // Opens the stop's page if it isn't on this one, brings the stop into view, then moves focus to the title here.
  useEffect(() => {
    let tries = 0, timer = 0
    here.current = false; voice.reset(); setProof(false); setMissing(false); setMore(listening.current)
    if (!button(id) && s.page !== 'signin') location.hash = link(s.page, s.item, s.own && account ? personaById(account).access[0].recordId : undefined)
    const arrive = () => {
      const el = button(id)
      if (!el && ++tries < 20) { timer = window.setTimeout(arrive, 50); return }
      setMissing(!el); setWaiting(!el); here.current = !!el
      put()
      // Only scrolls when the part or its popup isn't in view, so choosing a sticker doesn't move the page for nothing.
      const part = el && about(el), pop = box.current?.getBoundingClientRect()
      const bars = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bars')) || 72
      if (part && pop && (part.getBoundingClientRect().top < bars || pop.bottom > window.innerHeight - 12)) part.scrollIntoView?.({ block: 'start' })
      put()
      title.current?.focus({ preventScroll: true })
      if (listening.current) voice.play(0)
    }
    timer = window.setTimeout(arrive, 0)
    return () => window.clearTimeout(timer)
  }, [id, visit]) // eslint-disable-line react-hooks/exhaustive-deps

  // Next to its sticker, in the page itself, so both scroll together. Follows when the page changes size.
  // Without a sticker on the page it sits at the bottom of the screen instead.
  const about = (el: HTMLElement) => el.closest<HTMLElement>('.with-stop') ?? el
  const put = () => {
    const el = button(id), pop = box.current
    if (!pop) return
    pop.classList.toggle('loose', !el); pop.classList.toggle('far', !!s.clear)
    if (!el) { pop.style.removeProperty('left'); pop.style.removeProperty('top'); return }
    const spot = el.getBoundingClientRect(), part = about(el).getBoundingClientRect(), wide = document.documentElement.clientWidth
    // Beside the sticker where there's room, so the part to try stays in sight. Otherwise under it.
    const edge = wide - 12 - pop.offsetWidth, side = edge >= spot.right + 12
    pop.classList.toggle('beside', side)
    const left = side ? (s.clear ? edge : spot.right + 12) : Math.max(12, Math.min(spot.left - 24, edge))
    pop.style.left = `${left + window.scrollX}px`
    pop.style.top = `${(side ? spot.top - 8 : Math.max(spot.bottom, part.bottom) + 14) + window.scrollY}px`
    pop.style.setProperty('--tip', `${Math.max(16, Math.min(spot.left + spot.width / 2 - left - 9, pop.offsetWidth - 40))}px`)
  }
  useEffect(() => {
    put()
    window.addEventListener('resize', put)
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(put)
    ro?.observe(document.body); if (box.current) ro?.observe(box.current)
    return () => { window.removeEventListener('resize', put); ro?.disconnect() }
  }, [id, missing]) // eslint-disable-line react-hooks/exhaustive-deps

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

  const close = () => {
    const back = button(id) ?? document.getElementById('page-title')
    closeStop()
    quiet = true
    back?.focus({ preventScroll: true })
    quiet = false
  }
  // Escape on an open definition closes only that.
  const keys = (e: KeyboardEvent) => { if (e.key === 'Escape' && !(e.target as HTMLElement).matches('.term-btn[aria-expanded=true]')) { e.preventDefault(); close() } }
  const toggle = () => { if (voice.playing) { listening.current = false; voice.pause() } else { listening.current = true; setMore(true); voice.play() } }
  let line = -1
  const say = (p: (typeof parts)[number]) => (
    <p key={p.k} className={p.k === 'try' ? 'guide-try' : undefined}>{p.k !== 'what' && <strong>{x.parts[p.k]} </strong>}{p.lines.map(l => {
      const now = ++line === voice.at && voice.playing
      return <span key={l}><span className={now ? 'said-now' : undefined}><Words text={l} /></span> </span>
    })}</p>
  )

  return (
    <section ref={box} className="guide pop no-print" aria-labelledby="guide-title" inert={warning || undefined} onKeyDown={keys}>
      <div className="guide-top">
        <div>
          <p className="guide-where">{n < 0 ? x.extraWhere(s.page === 'signin' ? x.signInPage : t.routes[s.page]) : x.where(n + 1, stops.length, s.page === 'signin' ? x.signInPage : t.routes[s.page], x.tours[tour])}</p>
          <h2 id="guide-title" ref={title} tabIndex={-1}>{s.title[lang]}</h2>
        </div>
        <button type="button" className="btn ghost sm" onClick={close}>{x.close}</button>
      </div>
      <div id="guide-body">
        {/* Can be scrolled by keyboard when the words don't fit. */}
        <div className="guide-words" key={id} tabIndex={0} role="group" aria-label={x.words}>
          {missing && <p className="note"><Words text={s.account === account ? x.turnedOff : `${x.missing(personaById(s.account).user.name)} ${s.why ? `${s.why[lang]} ` : ''}${x.readOn}`} /></p>}
          <TermScope>
            {parts.slice(0, 2).map(say)}
            <Clip id={id}><button type="button" className="link-btn" aria-expanded={more} aria-controls="guide-rest" onClick={() => setMore(m => !m)}>{more ? x.less : x.moreWhy}</button></Clip>
            <div id="guide-rest" hidden={!more}>{parts.slice(2).map(say)}
          <div className="guide-more">
            {voice.can ? <label className="guide-speed">{x.speed} <select name="guide-speed" value={voice.rate} onChange={e => voice.setRate(Number(e.target.value))}>{RATES.map(r => <option key={r} value={r}>{r}x</option>)}</select></label> : <span className="muted small">{x.noVoice}</span>}
            <button type="button" className="btn ghost sm" aria-expanded={proof} aria-controls="guide-proof" onClick={() => setProof(p => !p)}>{x.proof}</button>
            <button type="button" className="link-btn" onClick={() => { (document.getElementById('page-title') ?? document.querySelector<HTMLElement>('.guide-switch .btn'))?.focus({ preventScroll: true }); endGuide() }}>{x.off}</button>
          </div>
          <div id="guide-proof"><Reveal>{proof && (
            <ul className="guide-proof">{(['code', 'test', 'doc'] as const).map(k => <li key={k}><a href={REPO + s.proof[k]} target="_blank" rel="noreferrer">{x.proofs[k]}<span className="sr"> {x.newTab}</span></a> <span className="muted small">{s.proof[k]}</span></li>)}</ul>
          )}</Reveal></div>
            </div>
          </TermScope>
          {n === stops.length - 1 && <div className="guide-more" role="group" aria-labelledby="more-tours"><strong id="more-tours">{x.more}</strong>{TOUR_IDS.filter(k => k !== tour).map(k => <button key={k} type="button" className="btn ghost sm" onClick={() => startGuide(k)}>{x.tours[k]}</button>)}</div>}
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
