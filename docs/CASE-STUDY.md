# Case study: a secure patient portal, built with AI-driven development

**The problem.** Patient portals carry the most sensitive data people have, and the bar for getting them right is high: every view logged, sessions that close themselves, identifiers that stay hidden, and an interface a 70-year-old can use on a phone. Patients also often see lab results before their doctor does, as a raw report written for clinicians, with no clear next step.

**What I built.** A working front end for a family clinic's patient portal with synthetic data: second-factor sign-in with lockout, appointments, secure messaging, lab results with a plain-language explanation next to each one, a follow-up you can book from any result and a tracker that keeps it open until the visit is done, medications and refills, billing, and a health summary. A Security page shows the visitor's own session: a hash-chained access log they can verify (and try to tamper with), live AES-GCM encryption of message drafts, an adjustable inactivity timeout, and each control mapped to the HIPAA Security Rule's technical safeguards.

**How.** Spec and threat model first, security helpers written before any screen with unit tests for the log, code check, masking and input rules, then typed React components generated in small pieces, one screen at a time. AI did most of the typing; the decisions about patients, risk and usability came from years of building patient-engagement software at InteliChart.

**Results on FHIR.** The results screen reads FHIR R4 Observation and DiagnosticReport resources (synthetic, LOINC-coded), the same shape a SMART on FHIR app gets from Epic, Cerner or athenahealth. It skips anything that isn't a final numeric result rather than show it wrong, and it tells the patient when their doctor hasn't reviewed a report yet.

**Accessibility.** Built to WCAG 2.1 AA, the same bar I owned for InteliChart's client-facing pages during its ONC certification. axe-core runs on every screen in the test suite, contrast is checked from the design tokens in both themes, and the timeout warning, focus handling and narrow-screen layout were reviewed by hand. The statement in the repo lists what hasn't been tested yet, such as screen readers.

**Stack.** React 19, TypeScript (strict), Vite, Web Crypto, Vitest. No UI framework, no trackers.

**What it shows a client.** I can ship regulated healthcare UI quickly without cutting corners on security or accessibility, and I can explain every control in plain language to compliance, product and engineering.

**Accounts for real families.** Six demo accounts show the workflows portals get wrong most often: a single patient, a caregiver with proxy access to a parent, the parent who grants it, two divorced parents who share three children but not each other's details, and their 15-year-old, whose record is partly private and who decides what each parent sees. A switcher opens each record and shows every person's photo, name and date of birth, so two children with the same name can't be mixed up (the demo includes that case). A banner always says whose record is open and on what authority, and every switch and view is logged under the account holder.

**Next for a real deployment.** A live FHIR R4 connection with SMART on FHIR launch, sign-in through the organization's identity provider plus passkeys, proxy rules enforced on the server with consent forms on file, and a server-side write-once audit trail under a BAA.

**Built for more patients.** The portal runs in English and Spanish from one typed translation layer, so a provider can add languages without missing text. Patients can enlarge text to 200%, switch to high contrast, reduce motion, use larger buttons, hear result notes read aloud, or read an easy-read version. Booking asks about interpreters, captions and text-only contact, and every clinic number comes with text and relay options. Caregivers and parents get a family view on Home, built only from what their access allows.
