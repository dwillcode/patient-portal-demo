import { rangeText, type LabResult } from './results'
import { num } from '../lib'
import { tr, td, type Who } from '../i18n'

/**
 * Plain-language explanations, written for a patient reading results at home,
 * possibly before their doctor has seen them. Short sentences, everyday words,
 * no diagnosis. The wording lives in the language files (src/i18n), so each
 * language gets its own phrasing rather than a word-for-word swap. Returned as
 * plain strings and rendered as text only.
 */
export interface Explanation {
  status: string
  meaning: string
  comparison: string
  context?: string
  nextStep: string
}

const YOU: Who = { self: true, name: '' }

/** who: your own record, or someone you have access to. */
export function explain(r: LabResult, who: Who = YOU): Explanation {
  const t = tr().explain
  const value = `${num(r.value)}${r.unit ? ` ${r.unit}` : ''}`
  return {
    status: t[r.flag],
    meaning: t.measures[r.loinc] ?? t.fallback,
    comparison: r.flag === 'unknown' ? t.noRange(who, value) : t.compare(who, value, r.flag, rangeText(r)),
    context: t.context[r.loinc]?.(r),
    nextStep: r.flag === 'normal' ? t.nothingToDo(who) : t.outside(who),
  }
}

/** Easy-read version: three very short lines, for low literacy or cognitive needs. */
export function explainEasy(r: LabResult, who: Who = YOU) {
  const t = tr().easy
  return {
    status: t.status(who, r.flag),
    checks: `${t.checks} ${t.measures[r.loinc] ?? t.fallback}`,
    next: t.next(r.flag),
  }
}

/** The test's display name in the current language. */
export const testName = (r: { name: string }) => td(r.name)
