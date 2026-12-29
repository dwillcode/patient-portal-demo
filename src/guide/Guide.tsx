import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { NameIn } from '../components/PersonLink'
import { Reveal } from '../components/Reveal'
import { Terms, TermScope } from '../components/Terms'
import { useT } from '../i18n'
import { cx } from '../lib'
import { link } from '../nav'
import { closeStop, endGuide, openStop, rewind, shrink, startGuide, useGuide } from './guide'
import { RATES, useNarrator } from './narrator'
import { PARTS, REPO, sentences, STOPS, TOUR, type StopId } from './stops'

const button = (id: StopId) => document.querySelector<HTMLElement>(`[data-stop="${id}"]`)

/** The numbered button beside a part of the page. Nothing at all while the guide is off. */
export function StopButton({ id }: { id: StopId }) {
  const { on, stop } = useGuide()
  const { t, lang } = useT()
  if (!on) return null
  const n = TOUR.indexOf(id) + 1
  return <button type="button" className={cx('stop', stop === id && 'on')} data-stop={id} aria-label={t.guide.stop(n, STOPS[id].title[lang])} aria-current={stop === id || undefined} onClick={() => openStop(id)}>{n}</button>
}
/** A heading with its stop beside it, not inside it, so the heading's name stays the same. The wrapper is always there, so turning the guide on or off never rebuilds the heading and loses focus. */
export function WithStop({ id, children }: { id?: StopId; children: ReactNode }) {
  const { on } = useGuide()
  return id ? <div className={on ? 'with-stop' : 'as-is'}>{children}<StopButton id={id} /></div> : children
}

/** Turns the guide on and off, on the sign-in page and "How it was built". The same button does both, so focus stays put. */
export function GuideSwitch({ signIn }: { signIn?: boolean }) {
  const { on } = useGuide()
  const { t } = useT()
  const x = t.guide
  return (
    <div className="guide-switch">
      <button type="button" className={cx('btn ghost', signIn && 'wide')} aria-describedby="guide-about" onClick={on ? endGuide : startGuide}>{on ? x.off : x.take}</button>
      <p id="guide-about" className="muted small" aria-live="polite">{on ? (signIn ? x.afterSignIn : x.isOn) : x.about}</p>
    </div>
  )
}

/** The panel at the bottom of the screen. The page scrolls clear of it. */
export function GuidePanel({ warning, onListening }: { /** The sign-out warning is up. */ warning: boolean; onListening: () => void }) {
  const { stop } = useGuide()
  // Signing out ends this page: the next visitor starts from the first stop.
  useEffect(() => rewind, [])
  return <Reveal pop>{stop && <Panel key="guide" id={stop} warning={warning} onListening={onListening} />}</Reveal>
}

function Panel({ id, warning, onListening }: { id: StopId; warning: boolean; onListening: () => void }) {
  const { small, visit } = useGuide()
  const { t, lang, tag } = useT()
  const x = t.guide, s = STOPS[id], n = TOUR.indexOf(id)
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
    if (!button(id)) location.hash = link(s.page, s.item)
    const arrive = () => {
      const el = button(id)
      if (!el && ++tries < 20) { timer = window.setTimeout(arrive, 50); return }
      setMissing(!el)
      el?.scrollIntoView?.({ block: 'center' })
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
          <p className="guide-where">{x.where(n + 1, TOUR.length, t.routes[s.page])}</p>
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
          {missing && <p className="note"><NameIn text={x.missing} /></p>}
          <TermScope>{parts.map(p => (
            <p key={p.k}>{p.k !== 'what' && <strong>{x.parts[p.k]} </strong>}{p.lines.map(l => {
              const now = ++line === voice.at && voice.playing
              return <span key={l}><span className={now ? 'said-now' : undefined}><Terms text={l} /></span> </span>
            })}</p>
          ))}</TermScope>
          <div className="guide-more">
            {voice.can ? <label className="guide-speed">{x.speed} <select name="guide-speed" value={voice.rate} onChange={e => voice.setRate(Number(e.target.value))}>{RATES.map(r => <option key={r} value={r}>{r}x</option>)}</select></label> : <span className="muted small">{x.noVoice}</span>}
            <button type="button" className="btn ghost sm" aria-expanded={proof} aria-controls="guide-proof" onClick={() => setProof(p => !p)}>{x.proof}</button>
            <button type="button" className="link-btn" onClick={() => { document.getElementById('page-title')?.focus({ preventScroll: true }); endGuide() }}>{x.off}</button>
          </div>
          <div id="guide-proof"><Reveal>{proof && (
            <ul className="guide-proof">{(['code', 'test', 'doc'] as const).map(k => <li key={k}><a href={REPO + s.proof[k]} target="_blank" rel="noreferrer">{x.proofs[k]}<span className="sr"> {x.newTab}</span></a> <span className="muted small">{s.proof[k]}</span></li>)}</ul>
          )}</Reveal></div>
        </div>
      </div>
      <div className="guide-bar">
        {voice.can && <button type="button" className="btn primary sm" onClick={toggle}>{voice.playing ? x.pause : voice.at ? x.resume : x.play}</button>}
        {n > 0 && <button type="button" className="btn ghost sm" onClick={() => openStop(TOUR[n - 1])}>{x.previous}</button>}
        {n < TOUR.length - 1 ? <button type="button" className="btn ghost sm" onClick={() => openStop(TOUR[n + 1])}>{x.next}</button> : <button type="button" className="btn ghost sm" onClick={close}>{x.finish}</button>}
      </div>
    </section>
  )
}
