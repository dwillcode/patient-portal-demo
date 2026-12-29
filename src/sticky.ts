import { useEffect } from 'react'

/** The header and menu stay put only while they take up no more than this much of the screen's height. */
export const MOST = 0.3

/**
 * How the bars at the top of the screen stick. When the header wraps onto more
 * than one line, the lines above its last group scroll away and only that group
 * stays. If even that leaves too little room to read (a phone on its side, very
 * large text, or a zoomed page), the header scrolls away as normal.
 */
export function stick(m: { menu: number; header: number; keepFrom: number; screen: number }) {
  const kept = m.header - m.keepFrom
  const header = m.menu + kept <= m.screen * MOST
  return { header, top: m.menu - m.keepFrom, bars: m.menu + (header ? kept : 0) }
}

/** Measures the bars and passes the result to the stylesheet, so focus and links always land below them. */
export function useStickyBars(header: string, group: string, menu?: string) {
  useEffect(() => {
    const root = document.documentElement
    const h = document.querySelector<HTMLElement>(header), g = document.querySelector<HTMLElement>(group), m = menu ? document.querySelector<HTMLElement>(menu) : null
    if (!h || !g) return
    const measure = () => {
      // On a wide screen the menu is a column beside the page, so it takes no height from it.
      const above = m && matchMedia('(max-width:900px)').matches ? m.offsetHeight + 20 : 0
      const pad = 10, from = Math.round(g.getBoundingClientRect().top - h.getBoundingClientRect().top)
      const s = stick({ menu: above, header: h.offsetHeight, keepFrom: from > pad + 24 ? from - pad : 0, screen: window.innerHeight })
      root.dataset.header = s.header ? 'stuck' : 'loose'
      root.style.setProperty('--menu-h', `${above}px`)
      root.style.setProperty('--header-top', `${s.top}px`)
      root.style.setProperty('--bars', `${s.bars}px`)
    }
    try { measure() } catch { return }
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    ;[h, g, m].forEach(e => e && ro?.observe(e))
    window.addEventListener('resize', measure)
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure); delete root.dataset.header; for (const v of ['--menu-h', '--header-top', '--bars']) root.style.removeProperty(v) }
  }, [header, group, menu])
}
