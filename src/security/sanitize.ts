/**
 * Input hygiene for free text that patients send to the care team.
 * React already escapes text on render, so this is defence in depth:
 * strip control characters, normalise Unicode, cap length.
 */
export const MAX_MESSAGE_LENGTH = 2000

export function cleanText(input: string, max = MAX_MESSAGE_LENGTH): string {
  return input
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .slice(0, max)
}

export interface MessageDraft { subject: string; body: string; to: string }

export function validateMessage(d: MessageDraft): string[] {
  const errors: string[] = []
  if (!d.to) errors.push('Choose who the message is for.')
  if (cleanText(d.subject).trim().length < 3) errors.push('Add a subject of at least 3 characters.')
  if (cleanText(d.body).trim().length < 10) errors.push('Write a message of at least 10 characters.')
  if (d.body.length > MAX_MESSAGE_LENGTH) errors.push(`Keep the message under ${MAX_MESSAGE_LENGTH} characters.`)
  return errors
}

/** Attachment allowlist: type checked by extension AND declared MIME, size capped. */
export const ALLOWED_TYPES: Record<string, string> = {
  pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
}
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

export function checkAttachment(name: string, type: string, size: number): string | null {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (!(ext in ALLOWED_TYPES) || ALLOWED_TYPES[ext] !== type) return 'Only PDF, JPG or PNG files can be attached.'
  if (size > MAX_ATTACHMENT_BYTES) return 'Attachments must be 5 MB or smaller.'
  if (size === 0) return 'That file is empty.'
  return null
}
