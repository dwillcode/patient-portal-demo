/** Strips control and invisible characters, normalises Unicode and caps length. No imports, so the admin app can use it too. */
export const MAX_MESSAGE_LENGTH = 2000

export function cleanText(input: string, max = MAX_MESSAGE_LENGTH): string {
  return input
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .slice(0, max)
}
