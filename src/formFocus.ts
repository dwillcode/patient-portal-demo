import { useEffect, useRef } from 'react'

/** Long enough for an opening form to reach its full height. */
const OPENED = 230

/** The first thing to fill in. In a group of radio buttons, that's the one already chosen, as the Tab key would do. */
export function firstField(form: HTMLElement): HTMLElement | null {
  const el = form.querySelector<HTMLElement>('input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled)')
  if (el instanceof HTMLInputElement && el.type === 'radio') {
    return [...form.querySelectorAll<HTMLInputElement>('input[type=radio]:checked')].find(r => r.name === el.name) ?? el
  }
  return el ?? form.querySelector<HTMLElement>('button')
}

/** Focuses a field and outlines it even after a tap, when browsers show nothing on a radio button. */
function arriveAt(el: HTMLElement) {
  el.focus({ preventScroll: true })
  el.dataset.arrived = ''
  el.addEventListener('blur', () => { delete el.dataset.arrived }, { once: true })
}

/** From an error to the field it's about: into view with its question, then focused. */
export function goToField(form: HTMLElement | null, name: string) {
  const all = [...(form?.querySelectorAll<HTMLInputElement>('input,select,textarea') ?? [])].filter(e => e.name === name)
  const el = all.find(e => e.type === 'radio' && e.checked) ?? all[0]
  if (!el) return
  const part = el.closest<HTMLElement>(el.type === 'radio' ? 'fieldset' : 'label') ?? el
  part.scrollIntoView?.({ block: part.offsetHeight > window.innerHeight / 2 ? 'start' : 'center' })
  arriveAt(el)
}

/**
 * For a form that opens when someone presses a button or follows a link: focus
 * goes to its first field. Name the form after its heading (aria-labelledby),
 * so a screen reader still says which form this is.
 */
export function useFormFocus(open = true) {
  const form = useRef<HTMLFormElement>(null)
  useEffect(() => {
    const el = form.current
    if (!open || !el) return
    const field = firstField(el)
    if (field) arriveAt(field)
    // Once it's fully open, bring all of it into view, or its start if it's taller than the screen.
    const timer = window.setTimeout(() => {
      const r = el.getBoundingClientRect(), pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0
      if (el.contains(document.activeElement) && (r.top < pad || r.bottom > window.innerHeight)) el.scrollIntoView?.({ block: 'start' })
    }, OPENED)
    return () => window.clearTimeout(timer)
  }, [open])
  return form
}
