/**
 * Demo second factor. A real portal would use TOTP or WebAuthn passkeys
 * verified server-side; here a random 6-digit code is generated with
 * crypto.getRandomValues and shown on screen in place of a text message.
 */
export const MAX_ATTEMPTS = 5

export function newCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000
  return n.toString().padStart(6, '0')
}

/** Constant-time comparison so response timing doesn't leak how many digits matched. */
export function codesMatch(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
