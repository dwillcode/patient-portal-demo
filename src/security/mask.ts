/** Minimum-necessary display: identifiers are masked until the user asks to see them. */
export function maskTail(value: string, visible = 4, char = '•'): string {
  const chars = [...value]
  let shown = 0
  return chars
    .reverse()
    .map(c => {
      if (!/[a-z0-9]/i.test(c)) return c
      return shown++ < visible ? c : char
    })
    .reverse()
    .join('')
}

export function maskEmail(email: string): string {
  const [user, domain] = email.split('@')
  if (!domain) return maskTail(email)
  return `${user.slice(0, 1)}${'•'.repeat(Math.max(user.length - 1, 2))}@${domain}`
}
