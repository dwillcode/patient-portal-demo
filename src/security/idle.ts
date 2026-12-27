import { useEffect, useRef, useState } from 'react'

/**
 * Automatic logoff (§164.312(a)(2)(iii)). Any pointer, key or scroll
 * activity resets the timer; a warning shows before the session ends.
 */
export function useIdleTimeout(opts: { timeoutMs: number; warnMs: number; onTimeout: () => void; enabled: boolean }) {
  const { timeoutMs, warnMs, onTimeout, enabled } = opts
  const [remaining, setRemaining] = useState(timeoutMs)
  const last = useRef(Date.now())
  const cb = useRef(onTimeout)
  cb.current = onTimeout

  useEffect(() => {
    if (!enabled) return
    last.current = Date.now()
    setRemaining(timeoutMs)
    const bump = () => { last.current = Date.now() }
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    events.forEach(e => window.addEventListener(e, bump, { passive: true, capture: true }))
    const tick = window.setInterval(() => {
      const left = timeoutMs - (Date.now() - last.current)
      setRemaining(left)
      if (left <= 0) { window.clearInterval(tick); cb.current() }
    }, 1000)
    return () => {
      events.forEach(e => window.removeEventListener(e, bump, { capture: true }))
      window.clearInterval(tick)
    }
  }, [enabled, timeoutMs])

  const extend = () => { last.current = Date.now(); setRemaining(timeoutMs) }
  return { remaining, warning: enabled && remaining <= warnMs, extend }
}
