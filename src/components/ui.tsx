import { WithStop } from '../guide/Guide'
import type { StopId } from '../guide/stops'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { maskTail } from '../security/mask'
import { usePortal } from '../store'
import { cx } from '../lib'
import { useConfig } from '../config/live'
import { hoursText } from '../config/hours'
import { useT } from '../i18n'
import { Terms, TermScope } from './Terms'

/** Plain text gets its glossary terms marked, unless `plain` is set. */
const withTerms = (x: ReactNode, plain?: boolean) => (typeof x === 'string' && !plain ? <Terms text={x} /> : x)

export function PageHead({ title, lead, action, plain, stop }: { stop?: StopId; title: string; lead?: ReactNode; action?: ReactNode; plain?: boolean }) {
  return (
    <header className="page-head">
      <div>
        <WithStop id={stop}><h1 tabIndex={-1} id="page-title">{title}</h1></WithStop>
        {lead && <p className="lead"><TermScope>{withTerms(lead, plain)}</TermScope></p>}
      </div>
      {action}
    </header>
  )
}

/** `item` marks the card as a deep-link target: its heading takes focus when a link points at it. */
export function Card({ title, children, className, aside, item, plain, stop }: { /** A guided tour stop beside the title. */ stop?: StopId; title?: ReactNode; children: ReactNode; className?: string; aside?: ReactNode; item?: string; plain?: boolean }) {
  return (
    <TermScope>
      <section className={cx('card', className, item && 'is-target')}>
        {title && <div className="card-head"><WithStop id={stop}><h2 data-item={item} tabIndex={item ? -1 : undefined}>{withTerms(title, plain)}</h2></WithStop>{aside}</div>}
        {children}
      </section>
    </TermScope>
  )
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info'; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>
}

/** Masked identifier. Revealing is logged and auto-hides after 10 seconds. */
export function Masked({ label, value, visible = 4 }: { label: string; value: string; visible?: number }) {
  const { log } = usePortal()
  const { t } = useT()
  const [shown, setShown] = useState(false)
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const toggle = () => {
    if (shown) { setShown(false); return }
    setShown(true)
    log('PHI_REVEAL', label)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setShown(false), 10_000)
  }
  return (
    <span className="masked">
      <span className="mono" aria-live="polite">
        {shown ? <span className="fade-in">{value}</span> : <><span aria-hidden="true">{maskTail(value, visible)}</span><span className="sr">{t.masked.hidden}</span></>}
      </span>
      <button type="button" className="link-btn" onClick={toggle} aria-label={shown ? t.masked.hideLabel(label) : t.masked.showLabel(label)}>
        {shown ? t.masked.hide : t.masked.show}
      </button>
    </span>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>
}

/**
 * How to reach the clinic, with text and relay options beside every phone
 * number, so no one has to make a voice call.
 */
export function ClinicContact({ compact = false }: { compact?: boolean }) {
  const { t, lang } = useT()
  const { canSee } = usePortal()
  const { practice: clinic } = useConfig()
  const tel = (n: string) => `tel:${n.replace(/\D/g, '')}`
  const sms = (n: string) => `sms:${n.replace(/\D/g, '')}`
  return (
    <div className={cx('contact', compact && 'compact')}>
      {!compact && <h3 className="contact-h">{t.contact.title}</h3>}
      <ul className="contact-list">
        <li><span className="contact-k">{t.contact.call}</span> <a href={tel(clinic.phone)}>{clinic.phone}</a></li>
        <li><span className="contact-k">{t.contact.text}</span> <a href={sms(clinic.text)}>{clinic.text}</a></li>
        <li><span className="contact-k">{t.contact.relay}</span> <a href="tel:711">711</a> <span className="muted">({t.contact.relayHow})</span></li>
        {canSee('messages') && <li><a href="#messages">{t.contact.secure}</a></li>}
      </ul>
      {!compact && <p className="muted small">{t.contact.hours(hoursText(clinic.hours, lang))}</p>}
      <p className="small"><strong>{t.contact.emergency}</strong></p>
    </div>
  )
}

/**
 * Reads text aloud with the browser's built-in speech (Web Speech API), in the
 * page's language. Hidden where the browser has no speech support.
 */
export function ReadAloud({ text, name, voice }: { text: string; name: string; /** For text that isn't in the page's language. */ voice?: string }) {
  const { t, tag: page } = useT()
  const tag = voice ?? page
  const [speaking, setSpeaking] = useState(false)
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
  useEffect(() => () => { if (speaking) synth?.cancel() }, [speaking, synth])
  // New words or a new language: stop what's still being read, since it no longer matches the page.
  const last = useRef(tag + text)
  useEffect(() => { if (last.current === tag + text) return; last.current = tag + text; synth?.cancel(); setSpeaking(false) }, [tag, text, synth])
  if (!synth || typeof SpeechSynthesisUtterance === 'undefined') return null
  const toggle = () => {
    if (speaking) { synth.cancel(); setSpeaking(false); return }
    synth.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = tag
    u.rate = 0.95
    u.onend = u.onerror = () => setSpeaking(false)
    setSpeaking(true)
    synth.speak(u)
  }
  return (
    <button type="button" className="btn ghost sm read-aloud" onClick={toggle} aria-pressed={speaking} aria-label={speaking ? t.speech.stopAria(name) : t.speech.readAria(name)}>
      <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d={speaking ? 'M7 7h10v10H7z' : 'M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12'} /></svg>
      {speaking ? t.speech.stop : t.speech.read}
    </button>
  )
}
