/**
 * The connection between the portal and an AI. The demo plugs in
 * `simulated.ts`; a live version would send the same requests to the
 * clinic's own server, which holds the key and talks to the AI provider.
 * Whatever answers, its lines go through `guard.ts` before anyone sees them.
 */
import type { Lang } from '../i18n'

/** One thing in the open record the AI may point to. */
export interface Source {
  /** For example `Observation/obs-a1c-2026-12`. */
  id: string
  kind: 'result' | 'message' | 'medicine' | 'reminder' | 'visit'
  /** The entry's name, as the record has it. */
  name: string
}
export type Section = 'results' | 'talk' | 'due' | 'before'

/** What an AI may propose: words, and the record entry they came from. */
export interface RawLine { source: string; section: Section; text: Record<Lang, string> }

export interface FollowUpQuestion { ask: Record<Lang, string>; options: { label: Record<Lang, string>; line: Record<Lang, string> }[] }

export interface Assistant {
  /** Drafts the list for one visit. */
  draft(visitId: string, sources: readonly Source[]): Promise<RawLine[]>
  /** Picks which written answer fits a question, by id, or null. It never writes the answer. */
  pick(question: string): Promise<string | null>
  /** A question about a concern, or null to keep the patient's own words. */
  followUp(visitId: string, concern: string): Promise<FollowUpQuestion | null>
}
