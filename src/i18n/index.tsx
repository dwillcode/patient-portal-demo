/**
 * A small, typed translation layer. Each language is one dictionary file with
 * the same shape as English (TypeScript enforces it), plus an optional map
 * for the demo data. To add a language: copy es.tsx, translate it, and add
 * one line to `languages` below. The practice turns Spanish on or off in the
 * admin app.
 */
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import en, { type Dict, type Who } from './en'
import es from './es'
import { getConfig } from '../config/live'
import { dataEs } from './data-es'

export const languages = {
  en: { name: 'English', tag: 'en-US', dict: en, data: {} as Record<string, string> },
  es: { name: 'Español', tag: 'es-US', dict: es, data: dataEs },
} as const
export type Lang = keyof typeof languages
export type { Dict, Who }

const KEY = 'ppd.lang'
const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in languages

function initialLang(): Lang {
  if (!getConfig().features.spanish) return 'en'
  try {
    const q = new URLSearchParams(location.search).get('lang')
    if (isLang(q)) return q
    const s = sessionStorage.getItem(KEY)
    if (isLang(s)) return s
  } catch { /* storage blocked */ }
  return 'en'
}

let current: Lang = initialLang()

/** The active language's dictionary, for code outside React components. */
export const tr = (): Dict => languages[current].dict
/** BCP 47 tag for dates and numbers, e.g. "es-US". */
export const localeTag = () => languages[current].tag
export const currentLang = () => current
/** Translate a string from the synthetic data; falls back to the original. */
export const td = (s: string | undefined): string => (s === undefined ? '' : languages[current].data[s] ?? s)

function apply(l: Lang) {
  current = l
  document.documentElement.lang = languages[l].tag.slice(0, 2)
  try { sessionStorage.setItem(KEY, l) } catch { /* storage blocked */ }
}

type LangCtx = { lang: Lang; t: Dict; setLang: (l: Lang) => void; td: typeof td; tag: string }
const Ctx = createContext<LangCtx | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, set] = useState<Lang>(() => { apply(current); return current })
  const value = useMemo<LangCtx>(() => ({
    lang, t: languages[lang].dict, td, tag: languages[lang].tag,
    setLang: (l: Lang) => { if (!isLang(l)) return; apply(l); set(l) },
  }), [lang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useT(): LangCtx {
  const v = useContext(Ctx)
  if (!v) throw new Error('useT must be used inside LanguageProvider')
  return v
}

/** For tests: switch language without a provider (resets storage too). */
export function setLangForTests(l: Lang) { apply(l) }
