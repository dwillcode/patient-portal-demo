# Changes on Dec 27, 2026

Changes to the patient portal demo after its first version (Dec 17, 2026).

New
- `vercel.json`: the same seven security headers as `public/_headers`, plus build command and output folder, so they apply on Vercel.

Edited
- `public/_headers`: comment now points to `vercel.json` and notes that GitHub Pages can't send headers. Header values unchanged.
- `src/views/About.tsx` ("How it was built" page): removed "An automated security review runs on every change" and "Nothing merges without a human read of the diff". The last step is now "Engineer owns the decisions". Test claims now name what is actually tested (audit log, second factor, masking, input checks, and a smoke test of every screen).
- `docs/AI-WORKFLOW.md`, `docs/CASE-STUDY.md`: same wording changes.
- `README.md`, `SECURITY.md`, `docs/THREAT-MODEL.md`: mention `vercel.json` next to `_headers`.

Not changed: all code that the tests touch. Tests were not re-run here (they passed on Dec 17); run `npm test` and `npm run build` once the files are merged.

# Changes on Dec 27, 2026 (second round): plain-language test results

- `src/views/Results.tsx` ("Test results" screen): rebuilt on FHIR-style data. Each result now shows a plain-language note (what the test measures, where the number falls against the lab's range, what to do next), says when a doctor hasn't reviewed the report yet, has a "Book a follow-up" button that opens the normal booking form, and a tracker (released, booked, visit done) that stays open until the visit is done. A "Your follow-ups" card lists every open one.
- New `src/data/fhir-bundle.ts`: synthetic FHIR R4 Bundle of LOINC-coded Observation and DiagnosticReport resources. Replaces the old lab lists in `src/data/patient.ts`. The lipid panel is unreviewed on purpose, to show the "seen before your doctor" case.
- New `src/fhir/`: types, a defensive parser (shows only final, numeric, LOINC-coded results), the plain-language notes and follow-up tracking, with 15 new unit tests in `fhir.test.ts`.
- `src/views/Appointments.tsx`: booking form can be opened from a result with the visit type, reason and linked result filled in; visits show which result they follow up on. Cancelling one reopens the follow-up.
- `src/views/Home.tsx`: results tile counts reports and open follow-ups from the FHIR data.
- Audit log gets a "Follow-up done" event; viewing a report is logged as `DiagnosticReport/<id>`.
- `src/smoke.test.tsx`: second smoke test opens the unreviewed lipid panel, checks the plain-language note, books a follow-up and marks it done.
- Docs: README (new "Test results in plain language" section), `docs/CASE-STUDY.md`, `docs/THREAT-MODEL.md` (new row for bad FHIR data), "How it was built" page.
- Results: `npm test` 30 passed (3 files); `npm run build` succeeded.

# Changes on Dec 27, 2026 (third round): WCAG 2.1 AA pass

Found and fixed
- Contrast: white text on the orange accent was 3.4:1 (hero button, unread count, skip link). Added a darker `--accent-bg` (5.2:1). The red "Yes, cancel" button was 2.3:1 in dark mode; now a fixed `--danger-bg` (6.5:1). Form-field, time-slot and outline-button borders were 1.3:1; now `--field` (3.9:1 light, 4.2:1 dark).
- Structure: sign-in page had no main landmark; top bar is now a banner; each report's expand button sits inside an `h2` and each result name is an `h3`; the page title changes with each screen.
- Keyboard and focus: the timeout dialog now keeps focus inside it, the page behind it is inert, and Escape means "Stay signed in"; accordion focus rings were clipped by the card edge; the file-attach button had no visible focus; the access log and headers tables scroll, so their scroll areas are now keyboard-focusable regions.
- Screen readers: masked identifiers read as "hidden" instead of a string of bullets; the unread count reads "1 unread"; the session timer reads "Automatic sign-out in 4:32"; invalid message fields are marked `aria-invalid`.
- Reflow: below 900 px the side navigation is a Menu button that opens a wrapping grid, instead of a sideways-scrolling strip.
- Hidden radio inputs for time slots no longer inherit a 44 px height.

Added
- `src/a11y.test.tsx`: axe-core (WCAG 2.0/2.1 A and AA plus best practice) on every screen and the main form and error states, and a check that axe catches a known failure.
- `src/contrast.test.ts`: contrast from the CSS tokens in both themes.
- `docs/ACCESSIBILITY.md`: accessibility statement with what was checked, how, and known gaps. Mentioned in README, `docs/CASE-STUDY.md` and the "How it was built" page.
- Dev dependencies: `axe-core` 4.10.3, `@types/node` 22.18.0.

Results: `npm test` 36 passed (5 files); `npm run build` succeeded.

# Changes on Dec 27, 2026 (fourth round): caregiver, single-patient and parent accounts

- Sign-in now starts with a choice of three demo accounts: Jordan Rivera (single patient), Marcus Bell (caregiver with proxy access to his mother Evelyn) and Alicia Moreno (parent of Sofia, 9, Mateo, 6, and Lucas, 15). New synthetic records for Marcus, Evelyn, Alicia and the three children, each with their own visits, messages, medications, bills, immunizations and FHIR lab results (`src/data/households.ts`).
- Record switcher in the top bar, a banner that always names whose record is open and on what authority, and an access card on the health summary showing who granted access and when it ends. Switches are logged as `RECORD_SWITCHED`, and every audit entry now names the record (`Patient/evelyn/...`) under the account holder's id.
- Lucas's record is limited under a teen privacy policy: messages, results and medications are hidden from the parent and show a plain explanation; visits, bills and immunizations stay visible.
- Results, follow-up booking and messages work per record. Plain-language notes name whose result it is; messages sent on someone else's record are signed "Marcus Bell for Evelyn"; follow-ups book with that person's own doctor. New notes for hemoglobin and TSH.
- The home screen leads with each person's own highlight; screens without data show empty states.
- Sign-in screens now set their own page titles; the whose-record banner is a labelled region (found by axe).
- Docs: README (new account table and a plain note that GitHub Pages can't send the response headers), SECURITY.md, threat model (new proxy-access row), case study, accessibility statement, and the "How it was built" page (proxy access moved from the roadmap to what's built).
- Tests: `src/data/households.test.ts`, `src/personas.test.tsx` (each account end to end) and `src/a11y-personas.test.tsx` (axe on every screen of every record). `npm test` 52 passed (8 files); `npm run build` succeeded.

# Changes on Dec 27, 2026 (fifth round): photos and a clearer record switcher

- Each record has a profile photo, noted as taken at the new-patient visit. They're simple illustrations drawn in code (`src/data/photos.ts`, `src/components/Avatar.tsx`), never photos of real people.
- The record switcher is now a button that opens a list showing every person's photo, name, date of birth and relationship (a native select can't show images). Arrow keys, Escape and focus return are handled and tested.
- The whose-record banner shows the open record's photo, name and date of birth; the health summary shows the photo with alt text and a caption.
- New same-name case: Alicia is also legal guardian of her niece, Sofia Moreno (4), so the switcher has to tell two Sofia Morenos apart.
- Date of birth: shown in full in the switcher and banner, only to the signed-in account holder and only for records they can open, because name plus date of birth is how clinics tell patients apart. It stays masked on the health summary. Written up in SECURITY.md; new threat-model row for picking the wrong dependent.
- Tests: same-name and keyboard tests in `personas.test.tsx`; axe runs on every screen of the new record too. `npm test` 54 passed (8 files); `npm run build` succeeded.

# Changes on Dec 27, 2026 (sixth round): AI-generated profile photos from one sprite

- The drawn portraits are replaced with eight AI-generated pictures of fictional people, matched to each person's age, including the children. (A Leonardo AI set was tried first and replaced before it went live.)
- All eight come from one image, `public/faces/patients.jpg` (1024 by 1024, 4 by 2 grid). The page shows each cell with CSS background-position, centred on the face and zoomed out, with the sides faded into the backdrop grey, so the image can be swapped without re-cropping. The grid layout is set in one place, `sprite` in `src/data/photos.ts`, and the README explains how to replace the image.
- The image is served from the site itself, which the Content Security Policy requires.
- Accessibility: decorative and hidden from screen readers next to a name; on the health summary, an image with the text alternative "Photo of Sofia Moreno, taken at the new-patient visit on Nov 14, 2025. AI-generated picture of a fictional person."
- New test checks that every crop stays inside its own cell. One existing test sometimes checked the access log before the entry's hash finished; it now waits for it.
- `npm test` 56 passed (9 files).

# Changes on Dec 27, 2026 (seventh round): bigger photos, collapsible sidebar, Spanish, accessibility features and a family view

- **Bigger photos** everywhere: 40 px in the top bar, 64 px in the record list and the whose-record banner, 72 px on family cards, 160 px on the health summary.
- **Collapsible sidebar** on wide screens: a button with `aria-expanded` shrinks it to icons; links keep their full names for screen readers and as tooltips; remembered for the session. Phones keep the Menu button.
- **Languages:** a typed translation layer in `src/i18n/` with English and Spanish (es-US, formal "usted"). Pickers on the sign-in page, the top bar and Settings, plus `?lang=es`. The page `lang` follows the setting; dates, times, money and lab values use the language's formats. Plain-language and easy-read notes are written per language. Demo data has its own Spanish map, and a test checks every displayed data string has an entry. Changing language is logged. Demo translation, not reviewed by medical translators.
- **Settings page:** text size 100% to 200% (all font sizes moved to rem), high contrast (checked to 7:1), reduce motion, larger buttons and links, easy-read notes, and an inactivity timeout from 1 to 60 minutes, saved per account on the device. The sign-in page starts plain.
- **Read aloud** for each result note with the browser's speech, in the page's language, and **easy-read** notes of three short sentences.
- **Accommodations at booking:** sign language or spoken-language interpreter, live captions for video visits, text-only contact and a free-text note, shown on the visit.
- **Contact options:** call, text, relay (711) and secure message wherever the clinic's number appears.
- **Visual alerts:** unread counts and the timeout warning in the tab title, a slow glow on the warning dialog, no sound anywhere.
- **Family view** on the account holder's Home: "Just me" or "Everyone in my care", a card per record built only from what the access allows (Lucas's private items show as private), logged per record, remembered for the session.
- **Screen readers:** a manual test script for NVDA and VoiceOver in `docs/SCREEN-READER-TESTS.md`, and tests for names, roles and states. Real screen reader testing is still to do.
- Tests: 77 passed (11 files), including axe on every screen of every account in Spanish.

# Changes on Dec 27, 2026 (eighth round): animated charts that respect motion settings

- The A1c trend (Home and Test results) draws its line, then fades in each point; each result's range bar grows and its marker slides into place. One pass, under a second each, no flashing (WCAG 2.3.1).
- Charts animate only when both the device's prefers-reduced-motion setting and the portal's Reduce motion switch allow it, and follow either one changing while the page is open. Otherwise the finished chart shows at once. A CSS media query guards it a second time.
- The chart's text alternative holds all its values from the first render, so screen readers don't wait.
- Tests for both modes and for the CSS limits. `npm test` 81 passed (11 files).

# Changes on Dec 27, 2026 (ninth round): Home tiles that say what they do

- Every Home tile and family-view row shows its action, such as "Read message", "View result", "View visit", "Book a visit", "View bill" or "Request renewal", in English and Spanish.
- A tile about one item links straight to it: one unread message opens that conversation, one new report opens that report, one bill or medicine goes to that row. Hero buttons now point at their item too.
- Links are real addresses (`#messages/t1`, `#results/<report>?for=evelyn`), so Back and bookmarks work. Focus lands on the item. A `?for=` link opens that person's record first, only if the account can see it.
- On accounts with more than one person, each tile shows the patient's photo, and its spoken name includes their name. Family cards already show the photo; their rows are now links, except a teen's private sections.
- Each tile is one link with nothing inside it. `npm test` 90 passed (12 files).
