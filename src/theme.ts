import { useSyncExternalStore } from 'react'

/**
 * Light, dark, or auto, which follows the device and is the default. It's kept
 * for the browser rather than the account, so the sign-in page and the admin
 * app match. styles.css has both sets of colors; this only picks one.
 */
export const THEMES = ['auto', 'light', 'dark'] as const
export type Theme = (typeof THEMES)[number]
export const THEME_KEY = 'ppd.theme'

let current: Theme = 'auto'
const listeners = new Set<() => void>()

function show(t: Theme) {
  current = t
  // With no data-theme, the page follows the device, even if that changes while it's open.
  if (t === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = t
  listeners.forEach(f => f())
}

/** Puts the saved choice on the page. */
export function loadTheme() {
  let saved: string | null = null
  try { saved = localStorage.getItem(THEME_KEY) } catch { /* storage blocked */ }
  show(THEMES.find(t => t === saved) ?? 'auto')
}

export function setTheme(t: Theme) {
  try { if (t === 'auto') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, t) } catch { /* storage blocked: lasts until the page closes */ }
  show(t)
}

if (typeof window !== 'undefined') {
  loadTheme()
  // Another tab changed it, or cleared everything.
  window.addEventListener('storage', e => { if (e.key === THEME_KEY || e.key === null) loadTheme() })
}

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f) } }
export const useTheme = () => useSyncExternalStore(subscribe, () => current)
