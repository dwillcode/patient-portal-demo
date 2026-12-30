# Security design

This demo shows how a patient portal's front end carries its share of the HIPAA Security Rule's technical safeguards (45 CFR §164.312). It uses synthetic data only.

## Safeguards and where they live

| Safeguard | In this demo | Code | Production adds |
|---|---|---|---|
| Access control §164.312(a) | Unique demo user per account, proxy and parent access scoped per record (full or limited, with who granted it and when it ends), a teen record that hides messages, results and medications from each parent unless the teen shares them, 6-digit second factor, lockout after 5 wrong codes, automatic sign-out after inactivity with a 30-second warning, screens and drafts cleared on sign-out (see Shared records for what stays in memory) | `security/mfa.ts`, `security/idle.ts`, `App.tsx`, `kept.ts` | OIDC with PKCE via the organization's identity provider, WebAuthn passkeys, server-enforced roles on every API call |
| Audit controls §164.312(b) | Every sign-in step, record switch, page view, identifier reveal, message, booking, cancellation and refill is logged under the account holder, with the patient's record named in each entry | `security/audit.ts` | Server-side, write-once audit storage kept 6 years, with alerting |
| Integrity §164.312(c) | Each log entry carries the SHA-256 of the one before it; editing or deleting an entry is detected. Free text is normalised, stripped of control and direction-override characters, and length-capped | `security/audit.ts`, `security/sanitize.ts` | Signed API responses, database checksums, record versioning |
| Person or entity authentication §164.312(d) | Random code from `crypto.getRandomValues`, constant-time comparison | `security/mfa.ts` | Identity proofing at enrollment, step-up checks for sensitive actions |
| Transmission security §164.312(e) | HTTPS only, no third-party scripts or analytics, attachments never leave the browser | `public/_headers`, `vercel.json` | TLS 1.2+, HSTS preload, short-lived signed download links |

## Other controls

- **Settings on the device.** Display and session settings (text size, contrast, motion, target size, easy-read notes, timeout) are saved in localStorage under the demo user's id. They hold no health information. The language choice is kept in sessionStorage.
- **Portal settings.** The admin app saves practice settings in localStorage. They hold no patient information, and the portal checks them before use. The admin roles in the demo are not a security control; see `docs/THREAT-MODEL.md`.
- **Family view.** The snapshot on a caregiver's or parent's Home page is built only from the sections their access allows for each record, and showing it logs one `FAMILY_VIEW` entry per record, so a teen's record shows that items are private without revealing them.
- **Telling patients apart.** The record switcher and the whose-record banner show each person's photo, full name and date of birth, because two dependents can share a name and picking the wrong one is a patient-safety risk. Name plus date of birth are the two identifiers clinics use to confirm a patient. Date of birth is shown there in full only to the signed-in account holder, and only for records they are allowed to open; opening a record is logged. Everywhere else (the health summary) it stays masked until revealed, and the reveal is logged.
- **Shared records.** A record that two people can open keeps its visits, messages, refill requests and payments in the page's memory after sign-out, so the next person sees them. This stands in for a server. It's gone when the page is reloaded or closed, is never written to the device, and only shows to an account that can open that part of the record. Someone with developer tools on the same open page could read it, so a real portal must keep it on the server. Drafts, visit lists, share codes and check-in answers are dropped at sign-out.
- **Two parents.** Neither can open the other's record or see their phone, email or address, including in printed copies and downloads. Neither is told what a teen shares with the other. All of this data is in the site's files, so these rules show the design and don't protect real data.
- **Minimum necessary display.** Date of birth, record number, phone, address and member ID are masked. Showing one is logged and it re-hides after 10 seconds.
- **Encrypted drafts.** Unsent messages are saved to `sessionStorage` as AES-GCM 256 ciphertext with a fresh IV each time. The key is non-extractable, lives only in memory, and is dropped at sign-out, which also clears the stored ciphertext.
- **No HTML rendering of user text.** Messages render through React text nodes; nothing uses `dangerouslySetInnerHTML`.
- **Attachment allowlist.** PDF, JPG and PNG only; extension and declared type must agree; 5 MB cap; empty files refused.
- **Headers.** `public/_headers` (Netlify, Cloudflare Pages) and `vercel.json` (Vercel) ship the same strict Content Security Policy, HSTS, `nosniff`, `no-referrer`, a locked-down Permissions-Policy and `no-store` caching. **The live demo on GitHub Pages can't send any of these headers.** There, only the Content Security Policy applies, as a meta tag added at build time (`CSP_META=1`), and it can't set `frame-ancestors`, so framing isn't blocked. HSTS, `nosniff`, `no-referrer`, the Permissions-Policy and `no-store` apply only when the build is deployed to a host that reads `_headers` or `vercel.json`.

## Tests

`npm test` covers the hash chain (intact, concurrent writes, edited entry, deleted entry), code generation and comparison, masking, text cleaning and attachment rules.
