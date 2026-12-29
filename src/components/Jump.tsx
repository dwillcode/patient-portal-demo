import { useEffect, useState, type MouseEvent } from 'react'
import { useT } from '../i18n'
import { cx } from '../lib'

const heads = () => [...document.querySelectorAll<HTMLElement>('#main .card h2')]
/** A heading's words, without the status line and badge on a result, or a definition that happens to be open. */
const words = (h: HTMLElement) => { const c = h.cloneNode(true) as HTMLElement; c.querySelectorAll('.term-def, .small, .badge').forEach(d => d.remove()); return (c.textContent ?? '').trim() }

/** Links to each section, for pages long enough to need them. Read from the headings, so the list can't drift from the page. */
export function OnThisPage() {
  const { t } = useT()
  const [names, setNames] = useState<string[]>([])
  const [open] = useState(() => { try { return matchMedia('(min-width:901px)').matches } catch { return true } })
  useEffect(() => {
    const main = document.getElementById('main')
    if (!main) return
    const read = () => setNames(old => { const now = heads().map(words); return now.join('\n') === old.join('\n') ? old : now })
    read()
    const mo = new MutationObserver(read)
    mo.observe(main, { childList: true, subtree: true, characterData: true })
    return () => mo.disconnect()
  }, [])
  const go = (i: number) => (e: MouseEvent) => {
    e.preventDefault()
    const h = heads()[i]
    if (!h) return
    if (!h.hasAttribute('tabindex')) h.tabIndex = -1
    h.focus({ preventScroll: true }); h.scrollIntoView?.({ block: 'start' })
  }
  if (names.length < 3) return null
  return (
    <nav className="jump no-print" aria-label={t.shell.onThisPage}>
      <details open={open}>
        <summary>{t.shell.onThisPage}</summary>
        <ul role="list">{names.map((n, i) => <li key={i}><a href={location.hash || '#home'} onClick={go(i)}>{n}</a></li>)}</ul>
      </details>
    </nav>
  )
}

/** Appears once someone is well down a page. Goes to the page title, for the screen and for the keyboard. */
export function BackToTop({ hidden }: { hidden?: boolean }) {
  const { t } = useT()
  const [far, setFar] = useState(false)
  useEffect(() => {
    const on = () => setFar(window.scrollY > window.innerHeight * 1.2)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <button type="button" className={cx('to-top no-print', far && 'on')} inert={hidden || undefined} onClick={() => { document.getElementById('page-title')?.focus({ preventScroll: true }); window.scrollTo(0, 0) }}>
      <svg viewBox="0 0 24 24" className="icon sm" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>{t.shell.toTop}
    </button>
  )
}
