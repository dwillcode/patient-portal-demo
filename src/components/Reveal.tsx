import { Children, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'

/** One curve and two short times for everything that opens or closes. Leaving is a little quicker. */
const EASE = 'ease-out', IN = 200, OUT = 150

/** No movement if the device or the portal's Reduce motion setting asks for less, or the browser can't animate. */
function canAnimate(el: Element) {
  if (typeof el.animate !== 'function' || document.documentElement.classList.contains('reduce-motion')) return false
  try { return !matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return true }
}

interface Props {
  /** What to show. Nothing (null, false, '') hides it. */
  children: ReactNode
  as?: 'div' | 'li' | 'span'
  className?: string
  /** `pop` is for things that float over the page: they fade and slide a little, and nothing else moves. */
  pop?: boolean
  /** Animate in even when it's there from the start. */
  appear?: boolean
  onGone?: () => void
}

/**
 * Eases content open when it appears and closed when it goes. Keep it mounted
 * and put the condition inside: `<Reveal>{open && <Form />}</Reveal>`.
 * Content that's there when the page opens doesn't animate. While it closes
 * it's inert, so nobody can focus or press something that has already gone.
 */
export function Reveal({ children, as: Tag = 'div', className, pop, appear, onGone }: Props) {
  const show = children !== null && children !== undefined && children !== false && children !== ''
  const last = useRef(children)
  if (show) last.current = children
  const [there, setThere] = useState(show)
  if (show && !there) setThere(true)
  const box = useRef<HTMLElement>(null)
  const settled = useRef(!appear && show ? 'in' : 'out')
  const from = useRef<{ height: number; opacity: number } | null>(null)

  useLayoutEffect(() => {
    const to = show ? 'in' : 'out'
    const wrap = box.current
    const el = pop ? wrap?.firstElementChild as HTMLElement | null : wrap
    if (!el || (settled.current === to && !from.current)) return
    const gone = () => { setThere(false); onGone?.() }
    if (!canAnimate(el)) { settled.current = to; from.current = null; if (!show) gone(); return }

    // Turned around half way: carry on from where it is.
    const start = from.current ?? { height: show ? 0 : el.offsetHeight, opacity: show ? 0 : 1 }
    from.current = null
    const parent = el.parentElement && getComputedStyle(el.parentElement)
    const gap = parent && /grid|flex/.test(parent.display) ? parseFloat(parent.rowGap) || 0 : 0
    const full = el.offsetHeight
    const at = (height: number, opacity: number): Keyframe => pop
      ? { opacity, translate: `0 ${(opacity - 1) * 6}px` }
      : { opacity, height: `${height}px`, marginBottom: `${full ? -gap * (1 - Math.min(1, height / full)) : 0}px`, overflow: 'clip' }
    const run = el.animate([at(start.height, start.opacity), show ? at(full, 1) : at(0, 0)], { duration: show ? IN : OUT, easing: EASE, fill: show ? 'none' : 'forwards' })
    run.onfinish = () => { settled.current = to; if (!show) gone() }
    return () => {
      if (run.playState === 'running') from.current = { height: el.offsetHeight, opacity: Number(getComputedStyle(el).opacity) }
      run.cancel()
    }
  }, [show]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!show && !there) return null
  return <Tag ref={box as never} className={[pop ? 'reveal-pop' : 'reveal', className].filter(Boolean).join(' ')} inert={!show || undefined}>{last.current}</Tag>
}

/** The same for a list: added items ease in, removed ones ease out where they were. Every child needs a key. */
export function RevealList({ children, as, className }: { children: ReactNode; as?: Props['as']; className?: string }) {
  const items = Children.toArray(children) as ReactElement[]
  const shown = useRef<ReactElement[]>(items)
  const opened = useRef(false)
  useLayoutEffect(() => { opened.current = true }, [])
  const now = new Set(items.map(i => i.key))
  const all = [...items]
  shown.current.forEach((old, i, prev) => {
    if (now.has(old.key)) return
    const after = prev[i - 1]
    all.splice(after ? all.findIndex(a => a.key === after.key) + 1 : 0, 0, old)
  })
  shown.current = all
  return all.map(item => (
    <Reveal key={item.key} as={as} className={className} appear={opened.current} onGone={() => { shown.current = shown.current.filter(s => s.key !== item.key) }}>
      {now.has(item.key) ? item : null}
    </Reveal>
  ))
}
