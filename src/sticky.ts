import { useEffect } from 'react'

/** The header and menu stay put only while they take up no more than this much of the screen's height. */
export const MOST = 0.3

/**
 * How the bars at the top of the screen stick. When the header wraps onto more
 * than one line, the lines above its last group scroll away and only that group
 * stays. If even that leaves too little room to read (a phone on its side, very
 * large text, or a zoomed page), the header scrolls away as normal.
 * The row of settings above them stays unless it and the menu alone are too much.
 */
export function stick(m: { util?: number; menu: number; header: number; keepFrom: number; screen: number }) {
  const kept = m.header - m.keepFrom, most = m.screen * MOST
  const util = m.util && m.util + m.menu <= most ? m.util : 0
  const above = util + m.menu, header = above + kept <= most
  return { header, util, top: above - m.keepFrom, bars: above + (header ? kept : 0) }
}

/** Measures the bars and passes the result to the stylesheet, so focus and links always land below them. */
export function useStickyBars(header: string, group: string, menu?: string, util?: string) {
  useEffect(() => {
    const root = document.documentElement
    const h = document.querySelector<HTMLElement>(header), g = document.querySelector<HTMLElement>(group), m = menu ? document.querySelector<HTMLElement>(menu) : null, u = util ? document.querySelector<HTMLElement>(util) : null
    if (!h || !g) return
    const measure = () => {
      // On a wide screen the menu is a column beside the page, so it takes no height from it.
      const above = m && matchMedia('(max-width:900px)').matches ? m.offsetHeight + 2 * (parseFloat(getComputedStyle(m.parentElement!).paddingTop) || 0) : 0
      const pad = 10, from = Math.round(g.getBoundingClientRect().top - h.getBoundingClientRect().top)
      const s = stick({ util: u?.offsetHeight ?? 0, menu: above, header: h.offsetHeight, keepFrom: from > pad + 24 ? from - pad : 0, screen: window.innerHeight })
      root.dataset.header = s.header ? 'stuck' : 'loose'
      root.dataset.util = s.util ? 'stuck' : 'loose'
      root.style.setProperty('--util-h', `${s.util}px`)
      root.style.setProperty('--menu-h', `${s.util + above}px`)
      root.style.setProperty('--header-top', `${s.top}px`)
      root.style.setProperty('--bars', `${s.bars}px`)
    }
    try { measure() } catch { return }
    const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure)
    ;[h, g, m, u].forEach(e => e && ro?.observe(e))
    window.addEventListener('resize', measure)
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure); delete root.dataset.header; delete root.dataset.util; for (const v of ['--util-h', '--menu-h', '--header-top', '--bars']) root.style.removeProperty(v) }
  }, [header, group, menu, util])
}
