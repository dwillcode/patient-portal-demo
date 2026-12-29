/**
 * Display and session settings, saved per account on this device. They're
 * comfort settings, not health information, so localStorage is fine; nothing
 * here identifies a patient beyond the demo user id in the key.
 */
export const TEXT_SCALES = [1, 1.25, 1.5, 1.75, 2] as const
export const LINE_SPACES = ['normal', 'more', 'most'] as const
export const TIMEOUTS = [1, 2, 5, 15, 30, 60] as const

export interface Prefs {
  textScale: (typeof TEXT_SCALES)[number]
  contrast: boolean
  reduceMotion: boolean
  bigTargets: boolean
  easyRead: boolean
  lines: (typeof LINE_SPACES)[number]
  wideLetters: boolean
  narrow: boolean
  timeoutMin: (typeof TIMEOUTS)[number]
}

export function defaultPrefs(): Prefs {
  let motion = false
  try { motion = matchMedia('(prefers-reduced-motion: reduce)').matches } catch { /* no matchMedia */ }
  return { textScale: 1, contrast: false, reduceMotion: motion, bigTargets: false, easyRead: false, lines: 'normal', wideLetters: false, narrow: false, timeoutMin: 5 }
}

const key = (userId: string) => `ppd.prefs.${userId}`

export function loadPrefs(userId: string): Prefs {
  const d = defaultPrefs()
  try {
    const raw = JSON.parse(localStorage.getItem(key(userId)) ?? 'null')
    if (!raw || typeof raw !== 'object') return d
    return {
      textScale: TEXT_SCALES.includes(raw.textScale) ? raw.textScale : d.textScale,
      contrast: typeof raw.contrast === 'boolean' ? raw.contrast : d.contrast,
      reduceMotion: typeof raw.reduceMotion === 'boolean' ? raw.reduceMotion : d.reduceMotion,
      bigTargets: typeof raw.bigTargets === 'boolean' ? raw.bigTargets : d.bigTargets,
      easyRead: typeof raw.easyRead === 'boolean' ? raw.easyRead : d.easyRead,
      lines: LINE_SPACES.includes(raw.lines) ? raw.lines : d.lines,
      wideLetters: typeof raw.wideLetters === 'boolean' ? raw.wideLetters : d.wideLetters,
      narrow: typeof raw.narrow === 'boolean' ? raw.narrow : d.narrow,
      timeoutMin: TIMEOUTS.includes(raw.timeoutMin) ? raw.timeoutMin : d.timeoutMin,
    }
  } catch { return d }
}

export function savePrefs(userId: string, p: Prefs) {
  try { localStorage.setItem(key(userId), JSON.stringify(p)) } catch { /* storage blocked */ }
}

/** Puts the display settings on the page: text scale as a CSS variable, the rest as classes on <html>. */
export function applyPrefs(p: Prefs) {
  const root = document.documentElement
  root.style.setProperty('--text-scale', String(p.textScale))
  root.dataset.textScale = String(p.textScale)
  root.classList.toggle('hc', p.contrast)
  root.classList.toggle('reduce-motion', p.reduceMotion)
  root.classList.toggle('big-targets', p.bigTargets)
  root.dataset.lines = p.lines
  root.classList.toggle('wide-letters', p.wideLetters)
  root.classList.toggle('narrow', p.narrow)
}

/** True when the device asks for less motion (prefers-reduced-motion), kept live. */
export function osPrefersReducedMotion(): boolean {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
}
