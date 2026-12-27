/**
 * Encrypted local drafts. A non-extractable AES-GCM 256 key is generated
 * with Web Crypto at sign-in and held only in memory; drafts are written to
 * sessionStorage as ciphertext. Signing out or timing out drops the key,
 * so anything left in storage is unreadable.
 */
const PREFIX = 'ppd.vault.'
let key: CryptoKey | null = null

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u))
const unb64 = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0))

function store(): Storage | null {
  try { return window.sessionStorage } catch { return null }
}

export async function openVault(): Promise<void> {
  key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

export function closeVault(): void {
  key = null
  const s = store()
  if (!s) return
  for (const k of Object.keys(s)) if (k.startsWith(PREFIX)) s.removeItem(k)
}

export const vaultOpen = () => key !== null

export async function encryptString(plain: string): Promise<string> {
  if (!key) throw new Error('Vault is closed')
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain))
  return `${b64(iv)}.${b64(new Uint8Array(ct))}`
}

export async function decryptString(packed: string): Promise<string> {
  if (!key) throw new Error('Vault is closed')
  const [iv, ct] = packed.split('.')
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct))
  return new TextDecoder().decode(pt)
}

export async function saveDraft(name: string, value: string): Promise<void> {
  const s = store()
  if (!s || !key) return
  if (!value) { s.removeItem(PREFIX + name); return }
  s.setItem(PREFIX + name, await encryptString(value))
}

export async function loadDraft(name: string): Promise<string> {
  const raw = store()?.getItem(PREFIX + name)
  if (!raw || !key) return ''
  try { return await decryptString(raw) } catch { return '' }
}

export function rawDraft(name: string): string {
  return store()?.getItem(PREFIX + name) ?? ''
}
