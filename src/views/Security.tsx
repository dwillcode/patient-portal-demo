import { useEffect, useState, useSyncExternalStore } from 'react'
import { audit, AuditLog, type AuditEntry } from '../security/audit'
import { encryptString, rawDraft, vaultOpen } from '../security/vault'
import { usePortal } from '../store'
import { Badge, Card, PageHead } from '../components/ui'

const safeguards = [
  { rule: 'Access control', cite: '§164.312(a)', demo: 'Unique demo user, second-factor code, lockout after 5 wrong codes, automatic sign-out after inactivity.', prod: 'OIDC with PKCE through the health system\'s identity provider, passkeys (WebAuthn), role-based access on every API call.' },
  { rule: 'Audit controls', cite: '§164.312(b)', demo: 'Every view, reveal, message, booking, follow-up and sign-in is logged below with a SHA-256 hash chain.', prod: 'Server-side audit trail in write-once storage, retained 6 years, with alerts on unusual access.' },
  { rule: 'Integrity', cite: '§164.312(c)', demo: 'Tampering with any past log entry breaks the chain, and the check below finds it. Message text is cleaned and length-capped.', prod: 'Signed API responses, database checksums, versioned records.' },
  { rule: 'Person or entity authentication', cite: '§164.312(d)', demo: 'Second factor with a random code and constant-time comparison.', prod: 'Identity proofing at enrollment, passkeys, step-up checks for sensitive actions such as proxy access.' },
  { rule: 'Transmission security', cite: '§164.312(e)', demo: 'Served over HTTPS only. No third-party analytics or trackers. Attachments never leave the browser.', prod: 'TLS 1.2+ with HSTS preload, strict Content Security Policy, signed and expiring download links.' },
]

const headers = [
  ['Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"],
  ['Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload'],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'no-referrer'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'],
  ['Cache-Control', 'no-store (on every response that carries patient data)'],
]

const label: Record<string, string> = {
  SIGN_IN_STARTED: 'Sign-in started', MFA_SUCCESS: 'Second factor passed', MFA_FAILED: 'Wrong code', MFA_LOCKED: 'Locked after wrong codes',
  VIEW: 'Viewed', PHI_REVEAL: 'Revealed', MESSAGE_SENT: 'Message sent', APPOINTMENT_BOOKED: 'Visit booked',
  APPOINTMENT_CANCELLED: 'Visit cancelled', FOLLOWUP_COMPLETED: 'Follow-up done', RECORD_SWITCHED: 'Opened record', REFILL_REQUESTED: 'Refill requested', ATTACHMENT_REJECTED: 'Attachment blocked',
  SESSION_EXTENDED: 'Session extended', SESSION_TIMEOUT: 'Timed out', SIGN_OUT: 'Signed out',
}

export function Security() {
  const { timeoutMin, setTimeoutMin } = usePortal()
  const entries = useSyncExternalStore(cb => audit.subscribe(cb), () => audit.list())
  const [check, setCheck] = useState<{ kind: 'ok' | 'bad'; text: string } | null>(null)
  const [sample, setSample] = useState('Blood sugar was 142 this morning')
  const [cipher, setCipher] = useState('')
  const draft = rawDraft('compose')

  useEffect(() => {
    if (!vaultOpen()) return
    let live = true
    encryptString(sample).then(c => { if (live) setCipher(c) })
    return () => { live = false }
  }, [sample])

  const verify = async () => {
    const broken = await AuditLog.verify(entries)
    setCheck(broken === null
      ? { kind: 'ok', text: `All ${entries.length} entries check out. The chain is intact.` }
      : { kind: 'bad', text: `Entry #${broken} doesn't match its hash.` })
  }
  const tamper = async () => {
    if (entries.length < 3) { setCheck({ kind: 'bad', text: 'Click around the portal first so there are a few entries to work with.' }); return }
    const copy: AuditEntry[] = entries.map(e => ({ ...e }))
    const i = Math.floor(copy.length / 2)
    copy[i] = { ...copy[i], resource: 'nothing-to-see-here' }
    const broken = await AuditLog.verify(copy)
    setCheck({ kind: 'bad', text: `On a copy of the log, I quietly changed entry #${copy[i].seq}. The check caught it at entry #${broken}. Your real log is untouched.` })
  }

  return (
    <>
      <PageHead title="Security & privacy" lead="How this portal protects health information, shown live with your own demo session." />

      <div className="grid2">
        <Card title="Your session">
          <dl className="facts">
            <div><dt>Second factor</dt><dd><Badge tone="good">Verified</Badge></dd></div>
            <div><dt>Encrypted drafts</dt><dd>{vaultOpen() ? <Badge tone="good">Key in memory only</Badge> : <Badge tone="bad">Closed</Badge>}</dd></div>
          </dl>
          <label>Sign out after inactivity
            <select value={timeoutMin} onChange={e => setTimeoutMin(Number(e.target.value))}>
              {[1, 2, 5, 15].map(n => <option key={n} value={n}>{n} minute{n > 1 ? 's' : ''}</option>)}
            </select>
          </label>
          <p className="muted small">Set it to 1 minute and wait to see the warning, then the automatic sign-out.</p>
        </Card>

        <Card title="Encryption on this device">
          <label>Type anything
            <input value={sample} onChange={e => setSample(e.target.value)} maxLength={200} />
          </label>
          <p className="tile-k">What's stored (AES-GCM, 256-bit, fresh IV each time)</p>
          <code className="cipher">{cipher || '…'}</code>
          {draft && <><p className="tile-k">Your unsent message draft, as stored</p><code className="cipher">{draft.slice(0, 160)}{draft.length > 160 ? '…' : ''}</code></>}
          <p className="muted small">The key can't be exported and is dropped when you sign out, so stored drafts become unreadable.</p>
        </Card>
      </div>

      <Card title="Access log" aside={<div className="row"><button className="btn sm primary" onClick={verify}>Verify the chain</button><button className="btn sm ghost" onClick={tamper}>Try tampering</button></div>}>
        {check && <p className={`check ${check.kind}`} role="status">{check.text}</p>}
        <div className="scroll log" tabIndex={0} role="region" aria-label="Access log entries, newest first">
          <table>
            <thead><tr><th>#</th><th>Time</th><th>Event</th><th>Record</th><th>Hash</th></tr></thead>
            <tbody>
              {[...entries].reverse().map(e => (
                <tr key={e.seq}>
                  <td>{e.seq}</td>
                  <td className="nowrap">{new Date(e.ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</td>
                  <td>{label[e.action] ?? e.action}</td>
                  <td className="mono">{e.resource}</td>
                  <td className="mono hash" title={e.hash}>{e.hash.slice(0, 10)}…</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="HIPAA technical safeguards, mapped">
        <div className="safeguards">
          {safeguards.map(s => (
            <article key={s.rule} className="sg">
              <h3>{s.rule} <span className="muted small">{s.cite}</span></h3>
              <p><Badge tone="info">In this demo</Badge> {s.demo}</p>
              <p><Badge>In production</Badge> {s.prod}</p>
            </article>
          ))}
        </div>
        <p className="muted small">This is a front-end demo with synthetic data. It shows how the safeguards look and behave; it isn't itself a HIPAA-compliant system, which also needs a covered back end, a business associate agreement and administrative controls.</p>
      </Card>

      <Card title="Response headers for a production deploy">
        <div className="scroll" tabIndex={0} role="region" aria-label="Production response headers"><table><tbody>{headers.map(([k, v]) => <tr key={k}><th scope="row" className="nowrap">{k}</th><td className="mono">{v}</td></tr>)}</tbody></table></div>
        <p className="muted small">Shipped with the source for Netlify, Cloudflare Pages and Vercel. The live demo runs on GitHub Pages, which can't send response headers, so there only the Content Security Policy applies, as a meta tag, and it can't block other sites from framing the page.</p>
      </Card>
    </>
  )
}
