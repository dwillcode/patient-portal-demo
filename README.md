# Patient portal demo

**Live demo:** https://dwillcode.github.io/patient-portal-demo/

A working front end for a secure patient portal, built with AI-driven development by an engineer with years of patient-engagement software experience. Every person, clinic and number in it is synthetic.

**What a visitor can do:** sign in with a second-factor code, see upcoming visits, book or cancel one, read and send secure messages (with encrypted drafts and attachment checks), review lab results with a plain-language note on each one, book a follow-up straight from a result and track it until the visit is done, request refills, view statements, and open a Security page that shows the session's own tamper-evident access log.

## Run it

```bash
npm install
npm run dev      # local dev server
npm test         # unit, smoke and accessibility tests (Vitest)
npm run build    # static build in dist/, deployable to any static host
```

## What's inside

| Path | What it holds |
|---|---|
| `src/security/` | Audit hash chain, second-factor code, idle timeout, AES-GCM draft vault, masking, input and attachment checks, and their tests |
| `src/data/patient.ts`, `src/data/fhir-bundle.ts` | All synthetic data. Lab results are FHIR R4 Observation and DiagnosticReport resources in a searchset Bundle |
| `src/fhir/` | FHIR parser, plain-language explanations, follow-up tracking, and their tests |
| `src/views/` | One file per screen |
| `public/_headers` | Production security headers (CSP, HSTS and more) for Netlify or Cloudflare Pages |
| `.github/workflows/pages.yml` | Runs the tests on every push to `main` and deploys the build to GitHub Pages, with the Content Security Policy in a meta tag since Pages can't send headers |
| `vercel.json` | The same security headers, plus build settings, for Vercel |
| `SECURITY.md` | Controls mapped to the HIPAA Security Rule's technical safeguards |
| `docs/THREAT-MODEL.md` | Threats per screen and the control for each |
| `docs/ACCESSIBILITY.md` | Accessibility statement: what was checked against WCAG 2.1 AA, how, and the known gaps |
| `docs/AI-WORKFLOW.md` | How the build used AI, and where the engineer's decisions sit |

## Test results in plain language

Patients often see lab results before their doctor does, and most portals still show the raw report written for clinicians. The Test results screen reads FHIR-shaped Observations and, for each result, says what the test measures, whether the number is in the lab's range, and what to do next. Reports a doctor hasn't reviewed yet say so. Any result can be booked for a follow-up through the normal appointments flow, and a tracker keeps it open (released, booked, visit done) until the visit is done; cancelling the visit reopens it. The parser skips anything that isn't a final, numeric, LOINC-coded result rather than show it wrong, and every explanation is rendered as plain text.

## Accessibility

The demo targets WCAG 2.1 AA. The test suite runs axe-core on every screen and the main form and error states, and checks colour contrast from the design tokens in both themes. Keyboard, focus, timing and reflow were checked by code review. It hasn't had an independent audit or screen-reader testing yet; `docs/ACCESSIBILITY.md` lists what was and wasn't checked.

## Real vs simulated

The security logic is real code running in the browser: SHA-256 hash chaining, AES-GCM encryption through Web Crypto, constant-time code comparison, lockout, idle sign-out, masking with logged reveals. What's simulated is the back end: the code shows on screen instead of arriving by text, data lives in memory, and payments are off. See `SECURITY.md` for what a production build adds.

This is a demo, not a HIPAA-compliant system. Compliance also needs a covered back end, a business associate agreement with the host, and administrative and physical safeguards.
