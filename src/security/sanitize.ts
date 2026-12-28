import { tr } from '../i18n'
/**
 * Input hygiene for free text that patients send to the care team.
 * React already escapes text on render, so this is defence in depth:
 * strip control characters, normalise Unicode, cap length.
 */
import { cleanText, MAX_MESSAGE_LENGTH } from './clean'
export { cleanText, MAX_MESSAGE_LENGTH }

export interface MessageDraft { subject: string; body: string; to: string }
export type MessageField = 'recipient' | 'subject' | 'message'
export interface FieldError { field: MessageField; text: string }

/** Returns one error per problem, each tied to the field it's about, in the current language. */
export function validateMessage(d: MessageDraft): FieldError[] {
  const e = tr().msgs.errors
  const errors: FieldError[] = []
  if (!d.to) errors.push({ field: 'recipient', text: e.to })
  if (cleanText(d.subject).trim().length < 3) errors.push({ field: 'subject', text: e.subject })
  if (cleanText(d.body).trim().length < 10) errors.push({ field: 'message', text: e.bodyShort })
  if (d.body.length > MAX_MESSAGE_LENGTH) errors.push({ field: 'message', text: e.bodyLong(MAX_MESSAGE_LENGTH) })
  return errors
}

/** Attachment allowlist: type checked by extension AND declared MIME, size capped. */
export const ALLOWED_TYPES: Record<string, string> = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
}
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

export function checkAttachment(name: string, type: string, size: number): string | null {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (!(ext in ALLOWED_TYPES) || ALLOWED_TYPES[ext] !== type) return tr().msgs.errors.fileType
  if (size > MAX_ATTACHMENT_BYTES) return tr().msgs.errors.fileSize
  if (size === 0) return tr().msgs.errors.fileEmpty
  return null
}
