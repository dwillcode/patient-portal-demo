import { useEffect, useRef, useState, type ReactNode } from 'react'
import { maskTail } from '../security/mask'
import { usePortal } from '../store'
import { cx } from '../lib'

export function PageHead({ title, lead, action }: { title: string; lead?: ReactNode; action?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1 tabIndex={-1} id="page-title">{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
      {action}
    </header>
  )
}

export function Card({ title, children, className, aside }: { title?: ReactNode; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={cx('card', className)}>
      {title && <div className="card-head"><h2>{title}</h2>{aside}</div>}
      {children}
    </section>
  )
}

export function Badge({ tone = 'neutral', children }: { tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info'; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>
}

/** Masked identifier. Revealing is logged and auto-hides after 10 seconds. */
export function Masked({ label, value, visible = 4 }: { label: string; value: string; visible?: number }) {
  const { log } = usePortal()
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
        {shown ? value : <><span aria-hidden="true">{maskTail(value, visible)}</span><span className="sr">hidden</span></>}
      </span>
      <button type="button" className="link-btn" onClick={toggle} aria-label={`${shown ? 'Hide' : 'Show'} ${label}`}>
        {shown ? 'Hide' : 'Show'}
      </button>
    </span>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>
}
