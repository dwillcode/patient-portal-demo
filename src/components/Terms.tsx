import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { Reveal } from './Reveal'
import { entry, findTerms } from '../i18n/glossary'

/** Which piece of text marks each term, so a term is marked once per section. */
const Scope = createContext<Map<string, string> | null>(null)
export function TermScope({ children }: { children: ReactNode }) {
  const [marked] = useState(() => new Map<string, string>())
  return <Scope.Provider value={marked}>{children}</Scope.Provider>
}

/** A glossary entry's name and definition in the current language. */
export function useDefinition() {
  const { t, lang } = useT()
  return (id: string) => {
    const g = entry(id)!
    return { term: g[lang].term, def: g.loinc ? t.explain.measures[g.loinc] : g[lang].def }
  }
}

/**
 * A term with its definition. It's a button, not a hover tip, so it works by
 * touch and keyboard too; the definition opens in a live region, so screen
 * readers read it out. Escape, or moving to something else, closes it.
 */
export function Term({ id, children }: { id: string; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [shift, setShift] = useState(0)
  const wrap = useRef<HTMLSpanElement>(null)
  const box = useRef<HTMLSpanElement>(null)
  const { lang } = useT()
  const { term, def } = useDefinition()(id)
  const boxId = useId()

  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', away)
    document.addEventListener('focusin', away)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('focusin', away)
      document.removeEventListener('keydown', key)
    }
  }, [open])

  // Keep the box on screen when the term is near the right edge.
  useLayoutEffect(() => {
    if (!open || !box.current) return
    const right = box.current.getBoundingClientRect().right
    setShift(was => Math.min(0, document.documentElement.clientWidth - 12 - (right - was)))
  }, [open])

  return (
    <span className="term" ref={wrap}>
      <button type="button" className="term-btn" data-term={id} aria-expanded={open} aria-controls={boxId} onClick={() => setOpen(o => !o)}>{children}</button>
      <span id={boxId} aria-live="polite" lang={lang}>
        <Reveal as="span" pop>{open && <span className="term-def" ref={box} style={{ left: shift }}><strong>{term}:</strong> {def}</span>}</Reveal>
      </span>
    </span>
  )
}

/** Text with its glossary terms marked, the first time each appears in the section. */
export function Terms({ text }: { text: string }) {
  const { lang } = useT()
  const own = useRef<Map<string, string>>(undefined)
  own.current ??= new Map()
  const marked = useContext(Scope) ?? own.current
  const me = useId()
  const parts = findTerms(text, lang)
  const ids = [...new Set(parts.flatMap(p => p.id ?? []))]

  for (const [id, by] of marked) if (by === me && !ids.includes(id)) marked.delete(id)
  for (const id of ids) if (!marked.has(id)) marked.set(id, me)
  const mine = new Set(ids.filter(id => marked.get(id) === me))
  useEffect(() => {
    for (const id of ids) if (!marked.has(id)) marked.set(id, me)
    return () => { for (const [id, by] of marked) if (by === me) marked.delete(id) }
  }, [text, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  return <>{parts.map((p, i) => (p.id && mine.delete(p.id) ? <Term key={i} id={p.id}>{p.text}</Term> : p.text))}</>
}

/** Definitions can't be opened on paper, so the words in some text print as a list. Not shown on screen. */
export function WordList({ texts, title }: { texts: string[]; title: string }) {
  const { lang } = useT()
  const define = useDefinition()
  const words = [...new Set(texts.flatMap(text => findTerms(text, lang).flatMap(w => w.id ?? [])))].map(define)
  if (!words.length) return null
  return <div className="print-only"><h3>{title}</h3><ul>{words.map(w => <li key={w.term}><strong>{w.term}:</strong> {w.def}</li>)}</ul></div>
}
