/** How the portal's menu is grouped, and what its search can find. */
import { wholeCare } from './choices'
import type { Access, Section } from './data/households'
import type { Feature } from './config/schema'
import type { Dict } from './i18n'
import { link } from './nav'

/** Home stands alone above these. Every page is in exactly one group. */
export const GROUPS = {
  care: ['appointments', 'messages', 'care-team'],
  health: ['results', 'medications', 'record'],
  account: ['billing', 'choices', 'settings', 'security'],
  help: ['helper', 'asl', 'glossary', 'about'],
} as const satisfies Record<string, readonly Section[]>
export type Group = keyof typeof GROUPS

/** Things to do inside a page, so a search for "pay" goes straight there. */
export const TASKS = [
  { id: 'book', page: 'appointments', item: 'new', needs: 'booking' },
  { id: 'write', page: 'messages', item: 'new' },
  { id: 'askBill', page: 'messages', item: 'new-billing' },
  { id: 'download', page: 'record', item: 'download' },
  { id: 'share', page: 'record', item: 'share', needs: 'sharing' },
  { id: 'outside', page: 'record', item: 'outside', needs: 'outside', whole: true },
  { id: 'readings', page: 'record', item: 'readings', needs: 'readings', whole: true },
  { id: 'pay', page: 'billing', item: 'pay', needs: 'payments' },
  { id: 'estimate', page: 'billing', item: 'estimate' },
  { id: 'who', page: 'choices', item: 'sharing', own: true },
  { id: 'timing', page: 'choices', item: 'results' },
  { id: 'pharmacy', page: 'choices', item: 'pharmacy', sees: 'medications' },
  { id: 'needs', page: 'choices', item: 'needs' },
  { id: 'report', page: 'settings', item: 'report' },
  { id: 'remind', page: 'choices', item: 'reminders' },
] as const satisfies readonly { id: string; page: Section; item: string; needs?: Feature; own?: boolean; whole?: boolean; sees?: Section }[]
export type TaskId = (typeof TASKS)[number]['id']

export interface Found { href: string; label: string; /** The page a task is on. */ page?: string }

/** Lower case with accents removed, so "facturacion" finds "Facturación". */
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const wordsOf = (s: string) => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/**
 * Pages and tasks that match every word typed, by the start of a word in the
 * name or its everyday synonyms. Only what this account can open is searched,
 * and the search never looks inside the record itself.
 */
export function searchMenu(query: string, pages: Section[], at: { t: Dict; access: Access; features: Record<Feature, boolean>; canSee: (s: Section) => boolean }): Found[] {
  const asked = wordsOf(query)
  if (!asked.length) return []
  const { t, access, features, canSee } = at
  const hit = (...text: string[]) => { const have = wordsOf(text.join(' ')); return asked.every(q => have.some(w => w.startsWith(q))) }
  const tasks = TASKS.filter(k => canSee(k.page) && !('needs' in k && !features[k.needs]) && !('own' in k && access.relation !== 'self') && !('whole' in k && !wholeCare(access)) && !('sees' in k && !canSee(k.sees)))
  return [
    ...pages.filter(p => canSee(p) && hit(t.routes[p], t.menu.words[p])).map(p => ({ href: link(p), label: t.routes[p] })),
    ...tasks.filter(k => hit(...t.menu.tasks[k.id])).map(k => ({ href: link(k.page, k.item), label: t.menu.tasks[k.id][0], page: t.routes[k.page] })),
  ]
}
