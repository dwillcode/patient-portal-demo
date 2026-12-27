import { Card, PageHead } from '../components/ui'

const steps = [
  { t: 'Spec first', d: 'Plain-language user stories for each screen, written from years of patient-portal work: what a patient needs to see, what they should never see, and what every action must log.' },
  { t: 'Threat model', d: 'An AI pass lists threats screen by screen (spoofing, tampering, data exposure, session hijack). The engineer keeps the real ones and turns each into a control, with a test wherever a front end can test it.' },
  { t: 'Generate against the spec', d: 'Typed React components generated from the spec in small pieces, one screen at a time. Security helpers are written first so screens build on them.' },
  { t: 'Prove each control', d: 'Unit tests cover the audit hash chain, the code check, masking, input cleaning, attachment rules, the FHIR parser, the plain-language notes and follow-up tracking. Smoke tests sign in, open every screen, and book a follow-up from a result through to done. TypeScript runs in strict mode.' },
  { t: 'Accessibility pass', d: 'Checked against WCAG 2.1 AA: axe-core runs on every screen in the tests, contrast is checked from the colour tokens in both themes, and keyboard order, focus, the timeout warning and phone-width layouts were reviewed in the code.' },
  { t: 'Engineer owns the decisions', d: 'AI does most of the typing. What to build, which risks matter and what ships are the engineer\'s calls, drawn from years of patient-portal work.' },
]

const realVsDemo = [
  ['Second factor, lockout, constant-time check', 'Real logic', 'The code arrives on screen instead of by text'],
  ['Inactivity timeout and warning', 'Real', 'Shortened so you can watch it happen'],
  ['Hash-chained access log', 'Real SHA-256 chain', 'Kept in memory, not on a server'],
  ['Encrypted drafts', 'Real AES-GCM via Web Crypto', 'Stored in this browser session'],
  ['Masking and reveal logging', 'Real', ''],
  ['Appointments, messages, refills', 'Working screens', 'No back end; resets when you sign out'],
  ['Caregiver and parent accounts with a record switcher', 'Working', 'Access rules live in the browser; a live portal enforces them on the server too'],
  ['Profile photo from the new-patient visit', 'Working', 'AI-generated pictures of fictional people, shown from one swappable image'],
  ['Plain-language results on FHIR data', 'Real parser and explanations', 'Reads a synthetic FHIR R4 Bundle instead of a live server'],
  ['Follow-up tracking from a result', 'Working', '"Mark visit done" stands in for the clinic closing the visit'],
  ['Payments', 'Turned off', 'Would hand off to a PCI-compliant processor'],
]

const roadmap = [
  'A live FHIR R4 connection with SMART on FHIR launch, so the results screen reads from Epic, Cerner or athenahealth sandboxes as it reads the demo data now',
  'Sign-in through the health system\'s identity provider (OIDC with PKCE) plus passkeys',
  'Proxy rules enforced on the server, with signed consent forms on file and access reviews when it ends',
  'Server-side audit trail in write-once storage, hosted under a business associate agreement',
  'Spanish language support, and plain-language notes reviewed by the clinic\'s own clinicians',
]

export function About() {
  return (
    <>
      <PageHead title="How it was built" lead="A working patient portal front end, built with AI-driven development by an engineer who spent years in patient engagement software." />
      <Card title="The workflow">
        <ol className="steps">{steps.map((s, i) => <li key={s.t}><span className="step-n" aria-hidden="true">{i + 1}</span><div><strong>{s.t}</strong><p>{s.d}</p></div></li>)}</ol>
      </Card>
      <div className="grid2">
        <Card title="Stack">
          <ul className="plain">
            <li>React 19 and TypeScript in strict mode</li>
            <li>Vite build, no UI framework, no analytics or trackers</li>
            <li>Web Crypto for hashing and encryption</li>
            <li>Vitest unit tests for the audit log, second factor, masking, input checks, the FHIR parser, the plain-language notes and follow-up tracking</li>
            <li>Lab results as FHIR R4 Observation and DiagnosticReport resources, coded with LOINC</li>
            <li>Synthetic data only, in one clearly marked file</li>
          </ul>
        </Card>
        <Card title="Next for a real deployment">
          <ul className="plain">{roadmap.map(r => <li key={r}>{r}</li>)}</ul>
        </Card>
      </div>
      <Card title="Accessibility">
        <p>This demo targets WCAG 2.1 AA. What was checked:</p>
        <ul className="plain">
          <li>Automated axe-core checks for WCAG 2.0 and 2.1 A and AA on every screen of every record that each of the three demo accounts can open, plus the follow-up form, booking and message errors, and the wrong-code error at sign-in</li>
          <li>Colour contrast worked out from the design tokens in light and dark themes: 4.5:1 for text, 3:1 for focus rings and field borders</li>
          <li>Code review of keyboard order, visible focus, headings and landmarks, labels and error messages, live announcements, the 30-second timeout warning, and layouts down to 320 pixels wide</li>
        </ul>
        <p className="muted small">Not yet done: testing with screen readers, in real browsers at 400% zoom, or with people with disabilities, and no independent audit. So it doesn't claim full conformance.</p>
      </Card>
      <Card title="What's real and what's simulated">
        <table className="stack">
          <thead><tr><th>Feature</th><th>Status</th><th>Demo difference</th></tr></thead>
          <tbody>{realVsDemo.map(([a, b, c]) => <tr key={a}><td>{a}</td><td>{b}</td><td>{c}</td></tr>)}</tbody>
        </table>
      </Card>
    </>
  )
}
