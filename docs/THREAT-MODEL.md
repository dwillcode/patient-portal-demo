# Threat model (STRIDE)

Drafted with an AI pass screen by screen, then reviewed by the engineer. Each kept threat maps to a control and, where a front end can test it, a test.

| Area | Threat | Type | Control in demo | Production control |
|---|---|---|---|---|
| Sign-in | Guessing the one-time code | Spoofing | 6 digits, 5 tries then lockout, constant-time check | Server-side rate limits, passkeys |
| Sign-in | Session left open on a shared computer | Information disclosure | Idle sign-out with warning; state discarded on sign-out | Short server sessions, refresh token rotation |
| Messages | Script injection through message text | Tampering / elevation | Text rendered as text only, control characters stripped, length capped | Same, plus server-side validation and output encoding |
| Messages | Malicious attachment | Tampering | Type and size allowlist; files never uploaded in demo | Malware scanning, content-type sniffing, isolated storage |
| Messages | Draft readable after sign-out | Information disclosure | Drafts encrypted with an in-memory key that's dropped at sign-out | Same pattern, or no local persistence |
| Test results | Preliminary, corrupted or mis-coded data shown to a patient as final | Integrity | FHIR parser shows only final, numeric, LOINC-coded results; bad references are dropped; tests cover each case | Same, plus server-side validation against FHIR profiles |
| Health summary | Shoulder-surfing identifiers | Information disclosure | Masked by default, reveal logged and auto-hidden | Same |
| Audit log | Covering tracks by editing the log | Repudiation / tampering | SHA-256 hash chain with verification | Write-once storage, separate audit service |
| Appointments | A map service learning who visits which clinic | Information disclosure | Maps drawn in the page; links to map apps hold only the clinic's address and send no referrer | Same |
| Visit preparation (simulated AI) | A patient relies on wrong or made-up AI text | Patient safety | Fixed accuracy notice always on screen; result lines written by the portal from the record, never by the AI; lines that don't point to a record entry are dropped; result and medicine questions go to the practice; nothing sends without a press; the sent list says it was prepared with AI | Same, plus accuracy testing, clinical review and monitoring |
| Visit preparation (simulated AI) | Someone describes an emergency to the AI and waits for a reply | Patient safety | Fixed 911 notice always on screen; typed text is checked for urgent words before the AI sees it, which stops the AI and shows 911 (and 988 for self-harm). The word lists are a demo draft and can miss things | Word rules reviewed by clinicians in every language offered, tested against real phrasing |
| Visit preparation (simulated AI) | Health details reaching an AI provider or the log | Information disclosure | No AI service is called; typed text is kept in memory and never logged; not offered on limited records | Requests go through the clinic's server, which holds the key, under a business associate agreement with no training on the data |
| Whole app | Third-party script leaking data | Information disclosure | No analytics or trackers; strict CSP in `_headers` and `vercel.json` | Same, plus subresource integrity |
| Whole app | Clickjacking | Tampering | `frame-ancestors 'none'` in production headers (not on the GitHub Pages demo, which can't send headers) | Same |
| Proxy access | Acting on the wrong dependent when two share a name | Patient safety / tampering | Switcher and banner show photo, name and date of birth for every record; picking a record needs a deliberate press | Same, plus a confirmation step before sending messages or booking for someone other than yourself |
| Family view | A parent seeing a teen's private items in a summary | Information disclosure | Each card is built only from the sections the access allows; private sections show the word Private and nothing else; showing the view is logged per record | The same rule enforced by the server's API, so the summary endpoint never returns private sections |
| Deep links | A crafted link (`#messages/<id>?for=<record>`) opening a record or section the account can't see, or injecting markup | Elevation of privilege, tampering | Item and record ids must match a short letters-digits-dash pattern or are dropped. `?for=` only switches to a record in the signed-in account's own access list, through the same audited switch as the menu; sections a teen keeps private still show the restricted page. Tests cover a link to someone else's record and odd characters |
| Proxy access | A caregiver or parent sees more than they're allowed, or acts on the wrong person's record | Information disclosure / repudiation | Access scoped per record; a teen record hides messages, results and medications; a banner always names whose record is open; switches and every view are logged with the record named | Same rules enforced server-side on every API call, consent forms on file, access that expires and is reviewed |
| Billing | Card data passing through the portal | Information disclosure | Payments disabled | Hosted payment page from a PCI-compliant processor |

Out of scope for a front-end demo: server compromise, insider access, backups, and the administrative safeguards a covered entity must run.
