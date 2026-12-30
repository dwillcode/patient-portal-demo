# Patient portal demo

**Live demo:** https://dwillcode.github.io/patient-portal-demo/

A working front end for a secure patient portal, built with AI-driven development by an engineer with years of patient-engagement software experience. Every person, clinic and number in it is synthetic.

**What a visitor can do:** pick one of six demo accounts (a single patient, a caregiver for a parent, the parent who shares that access, two divorced parents who share custody of three children, or their teenage son), sign in with a second-factor code, see upcoming visits, book or cancel one, read and send secure messages (with encrypted drafts and attachment checks), review lab results with a plain-language note on each one, book a follow-up straight from a result and track it until the visit is done, request refills, view statements, and open a Security page that shows the session's own tamper-evident access log.

**Also:** English and Spanish (with room for more languages), a family view on Home for caregivers and parents, display settings (text up to 200%, line and letter spacing, a narrow page, high contrast, reduced motion, larger buttons), a longer inactivity timeout if needed, read-aloud and easy-read result notes, interpreter and caption requests at booking, and text and relay options beside every clinic phone number. Add `?lang=es` to the address to open the demo in Spanish.

## The page about my work

[`/work/`](https://dwillcode.github.io/patient-portal-demo/work/) is for clinics that may hire the engineer. It has two case studies, this portal and the audit demo, in English only. `/features/` now leads there.

- **One list drives it.** `work/problems.ts` has each problem's words, its clip, its tests and its "Try it yourself" link. Add to it in the same pull request as the feature.
- **Try it yourself.** `?try=family` and the others in `src/tries.ts` open the portal with the right person picked and keep the steps on screen. The visitor signs in and presses everything.
- **Clips** are recorded from the real portal by `work/record.mjs`, which needs Playwright and ffmpeg. So are the small clips in the tour's popups. A test fails when a screen shown in a clip has changed since. To record the ones that are out of date, build and preview on port 4198, then run `node work/record.mjs`.
- **Test counts** come from the run that published the site (`checks.ts`). To see them locally, run `CHECKS=1 npm test` and then `npm run build`.

## Before-and-after audit demo

`/audit/` reports 12 accessibility problems found on a real clinic's public website, which isn't named. `/audit/before/` and `/audit/after/` are a made-up clinic's site with those problems and with them fixed. Both come from the same content in `audit/pages.ts`, where every difference depends on `fix`. Styles and scripts are in `public/audit/`. English only.

The results table comes from a real browser. After changing either version, build and preview the site, then run `node audit/measure.mjs http://localhost:4198/` (it needs Playwright). A test fails if the saved results are out of date.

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
| `src/assistant/` | The simulated AI for visit preparation and the portal helper, and the fixed safety rules every AI line and typed word goes through |
| `src/config/` | The settings a practice can change, the rules they must pass, and read-only access for the portal |
| `src/admin/`, `admin/index.html` | The admin app, a second page in the same build. The only code that writes settings |
| `src/views/` | One file per screen |
| `public/_headers` | Production security headers (CSP, HSTS and more) for Netlify or Cloudflare Pages |
| `.github/workflows/pages.yml` | Runs the tests on every push to `main` and deploys the build to GitHub Pages, with the Content Security Policy in a meta tag since Pages can't send headers |
| `vercel.json` | The same security headers, plus build settings, for Vercel |
| `SECURITY.md` | Controls mapped to the HIPAA Security Rule's technical safeguards |
| `docs/THREAT-MODEL.md` | Threats per screen and the control for each |
| `docs/ACCESSIBILITY.md` | Accessibility statement: what was checked against WCAG 2.1 AA, how, and the known gaps |
| `docs/SCREEN-READER-TESTS.md` | Step-by-step checks for NVDA and VoiceOver, still to be run |
| `src/i18n/` | The translation layer: one file per language, checked against English by TypeScript, plus Spanish for the demo data |
| `src/prefs.ts` | Display and session settings, saved per account on the device |
| `docs/AI-WORKFLOW.md` | How the build used AI, and where the engineer's decisions sit |

## Six demo accounts

| Account | Who | Records it can open |
|---|---|---|
| Single patient | Jordan Rivera | Their own |
| Caregiver with proxy access | Marcus Bell | His own, and his mother Evelyn's (full access granted by Evelyn, with an end date) |
| Patient who shares access | Evelyn Bell | Her own. She chooses what Marcus can see of it |
| Parent of three | Alicia Moreno | Her own, Sofia's (9) and Mateo's (6) in full, Lucas's (15) with limited access, and her niece's, who is also named Sofia Moreno (4), as legal guardian |
| Parent with joint custody | Daniel Moreno | His own, Sofia's (9) and Mateo's (6) in full, and Lucas's (15) with limited access. Not Alicia's or her niece's |
| Teen with private records | Lucas Moreno (15) | His own. He chooses, for each parent, who can see his messages, results and medications |

### Two parents, one child

Alicia and Daniel are divorced, share custody and live apart. Each has their own sign-in, and both see the same record for each child. The same setup works for married, separated or divorced parents, so the portal never states which they are.

- Each sees who booked, moved or cancelled a visit and who wrote each message. Before writing, a line says who else can read it. Unread marks are separate for each parent.
- Each bill names the parent it goes to. The other can see it, but isn't told they owe it and can't open the other's receipt.
- Neither sees the other's own record, phone, email or address. A child's contact details show only what that parent gave the clinic.
- Lucas chooses for each parent, and neither is told what he shares with the other. What he writes when booking a visit isn't shown to either.
- A list on Your choices and Health summary names everyone who can open the child's record. One parent can't remove another. **Court orders that limit a parent's access aren't built:** the page says the clinic sets those up from the paperwork.

This policy is made up. Real rules depend on the state and the court order.

Each record except Daniel's, which shows initials for now, has a profile photo, the kind a clinic takes at the new-patient visit; in the demo each one is an AI-generated picture of a person who doesn't exist, and all eight come from one image that's easy to swap (see Changing the profile photos below). A record switcher in the top bar opens any record the account can see and lists each person with their photo, name, date of birth and relationship, so the two Sofia Morenos can't be confused. A banner under it always repeats the photo, name and date of birth of the open record, and says on what authority it's open. Every switch, and every page viewed afterwards, is written to the access log under the account holder's name with the patient's record named, for example `Patient/evelyn/results`. Lucas's record follows a typical teen privacy policy: a parent sees visits, bills and immunizations, while messages, results and medications stay between Lucas and the care team and show a plain explanation instead, unless Lucas signs in and shares them under Your choices. Messages sent on someone else's record are signed "Marcus Bell for Evelyn". Results, follow-up booking and plain-language notes work on every record and name whose result it is ("Evelyn's result is 5.8 mIU/L…").

## Family view

When a caregiver or parent opens their own Home page, a toggle chooses between "Just me" and "Everyone in my care". The family view shows a card for each record the account can open, with the next visit, unread messages, new results and open follow-ups, renewals due, balance and care reminders, and a button to open that record. Each card shows only what the account's access allows: Lucas's card says his messages, results and medications are private. Showing the family view writes one entry per record to the access log (`Patient/lucas/snapshot`), and the toggle is remembered for the session.

## Portal settings (admin app)

Practice staff have their own app at [`/admin/`](https://dwillcode.github.io/patient-portal-demo/admin/), separate from the patient portal. They can change the practice name, phone numbers, phone hours and color set; turn billing, paying online, online booking, earlier-time requests, online check-in, visit preparation, share codes and Spanish on or off; and show a notice such as a holiday closure. An editor drafts and previews changes, an approver publishes them, and History keeps every version with who, when and why. An approver can publish their own changes, and History marks that nobody else checked them.

The 911 and AI notices, two-step sign-in, automatic sign-out, activity log, secure messages and main phone number can't be turned off. Damaged or unknown settings are ignored and the portal uses its defaults.

**In the demo**, settings are saved in the browser, so changes show only in the browser they were made in, and the staff roles show how approval works without enforcing it: anyone can open the page. A real deployment needs a server that stores the settings, checks the role on every change and keeps a history nobody can edit.

To try it, open the admin app and the portal in two tabs, publish a change, and watch the portal update. "Reset the demo" on the History page puts everything back.

## Languages

The interface, dates, numbers and the plain-language result notes are available in English and Spanish, from a picker on the sign-in page, in the top bar and in Settings, or with `?lang=es` in the address. The page's `lang` attribute changes with it, so screen readers switch voice. Each language is one file in `src/i18n/`, and TypeScript fails the build if a translation is missing a key, so a provider can add languages without anything going blank. Messages from the care team stay in the language they were written in, as they would in a real portal. The Spanish is a demo translation: a real deployment would have it reviewed by qualified medical translators.

## Portal helper (simulated AI)

A page that answers a set list of questions about finding things, visits, bills and what words mean, with a link to the right page. **No AI service is called.** Typed text is checked for urgent words first, then for questions about results or medicines, which go to the practice. Only then does the simulated AI see it, and all it can do is pick an answer from the list. The portal writes the answer itself from the open record, so the AI can't invent a date, an amount or a link. With no matching answer, it says so and offers a message or a call. The rules are in `src/assistant/helper.ts`; a live model would replace only `pick` in `src/assistant/simulated.ts`.

## Get ready for your visit (simulated AI)

Jordan's January 8 visit and Evelyn's January 12 visit have a "Get ready for this visit" button. A simulated AI drafts a short list from the record, asks about a concern, and the patient edits the list and sends it to the doctor. **No AI service is used:** the replies are written ahead of time in `src/assistant/simulated.ts`, and the page says so. A live version would replace that file with calls to the clinic's own server.

The safety rules around it are working code. An accuracy notice and a 911 notice are always on screen and can't be closed. Typed text is checked for urgent words before the AI gets it. The AI never says what a result means: those questions, and questions about medicines, go to the practice. Lines that don't point to an entry in the record are dropped, and "See a mistake get caught" shows that happening. The urgent word lists are a demo draft that no clinician has reviewed.

## Before a visit

Appointments has four things to do before a visit:

- **Check in online:** contact details, insurance, medicines, allergies, a few questions and a sample form to sign. Answers are marked for the clinic to review and never change the record. A 911 notice is always on screen, and the "what matters most" box is checked for urgent words.
- **Reschedule:** the old time is kept until the new one is set, and the reason and any interpreter request move with the visit.
- **Ask for an earlier time (simulated):** a "Demo" button plays the clinic's offer.
- **Add to calendar:** on each upcoming visit, on Home for each person's next visit, and after check-in. It opens Google Calendar with the visit filled in, or saves a file for Apple Calendar, Outlook and others. Both say only "Appointment", the time and any street address, because other people can often see a calendar.

Check-in opens 30 days ahead so the demo has something to show; portals often use about 7 (`CHECK_IN_DAYS` in `src/visits.ts`). It isn't offered on a limited record, such as a teen's, because some answers are private. The practice can turn check-in and earlier-time requests off in the admin app.

## After a visit

Each past visit in Appointments has a summary: the reason, what was decided, numbered next steps that link to where they're done, and when to get help. The doctor's note is below it, in the doctor's own words, with hard terms defined.

- **Printing:** black on white with no menus or buttons, with or without the note. Definitions print as a list, because nothing can be tapped on paper.
- **Spanish:** the summary is translated. The note stays in English and is marked as English, so screen readers pronounce it correctly; its definitions are in Spanish.
- **Teens:** a parent sees that a visit happened, but can't open its summary, whatever the teen shares. The teen can. There's no server in this demo, so the made-up text is in the site's files; a real server would never send it to a parent.
- **Admin app:** there's no switch to hide notes, because patients have a right to them.

The text is in `src/data/summaries.ts`.

## Take your record with you

From Health summary, a patient can choose which parts to take, then:

- **Print or save as PDF:** black on white, with definitions listed at the end.
- **Large print:** prints at 18 point or more. It starts on for someone whose saved communication needs include large print.
- **Download plain text:** `health-record.txt`, one thing to a line, for braille displays and screen readers, or to restyle.
- **Download a file:** a FHIR R4 file (`health-record.json`) that another health system could read. Every entry is marked as test data. It's in English in both languages.
- **Share with a doctor (simulated):** a code that lasts 1 hour, 1 day or 7 days and can be stopped early. "See what they see" shows the other person's view. Nothing leaves the browser.

Each is in the access log, without the code or who it was for. `src/portable.ts` decides which parts can leave, so all three follow the same rule: for a teen, a parent gets only contact information and immunizations, plus results or medications if the teen shares them. The practice can turn share codes off in the admin app, but not printing or downloading, because patients have a right to a copy.

## Clearer bills

- **Estimate a cost:** what a common visit might cost, marked as an estimate and not a bill, with what could change it. Prices are made up.
- **Pay a bill (simulated):** pay all of it, or split it over 2 to 6 months with at least $10 a month and no interest. A check step comes before anything is paid, then a receipt that can be printed. The card is made up, and there's nowhere to type a real one.
- **Who can do what:** a caregiver can pay in full with their own card, but only the person who owes the bill, or a child's parent, can start a plan.

Balances on Home, in the family view and on Billing all follow a payment. The sums are in `src/bills.ts`. The practice can turn paying online off in the admin app; bills and estimates stay.

## A menu you can search

Pages are grouped under Care, Health record, Account and Help, with a search above them. It knows everyday words ("labs", "shots", "pay") and goes straight to common tasks, such as paying a bill or changing pharmacy. It only offers what the account can open, and never searches the record itself. The groups and tasks are in `src/menu.ts`, and the words in `src/i18n/`.

## Communication needs

Saved once under Your choices, then used everywhere: a sign language or spoken-language interpreter, live captions, large print, a note for staff, and "text or secure message only, no phone calls". Every upcoming visit follows the saved needs, booking starts from them, check-in shows them, and someone who doesn't want calls has that added to the messages they send. A visit changed on its own keeps its own answers. Help at visits belongs to the patient's record; how to be contacted belongs to whoever is signed in, because the person the clinic calls may be a deaf parent. Each visit says whether its interpreter is requested or confirmed; a demo button plays the clinic. The rules are in `src/needs.ts`.

Every page ends with the same ways to reach the clinic: message, text, call and relay (711). There's no admin switch for any of this, for the same reason there's none for the 911 notices.

- **Interpreter on screen:** in the simulated video visit, a confirmed interpreter appears beside the doctor. The patient chooses who is largest and can make captions bigger. If no interpreter is confirmed, the call says so and offers ways to ask for one.
- **Report an accessibility problem:** a short form at the end of every page. It notes the page's name, warns against health details, and offers an answer by text or message. Sending is simulated, and the words never reach the access log.
- **ASL videos:** a page that holds the words for four videos. None are made yet: they need a fluent Deaf signer, and the portal won't show computer-made signing.

## Guided tour

For people looking at the work, not patients. "Take the guided tour" on the sign-in page or on How it was built puts numbered pink stickers beside the parts worth talking about. "Tour stickers" at the top of every page shows them right there, without leaving the page. Each one starts with something to try on that part, and a short silent clip of someone doing it. The clip can be paused, and doesn't move by itself when less motion is asked for. There are three tours, Highlights, Accessibility, and Security and privacy, with 16 stops in all. Each opens a panel with what it is, the problem, the decision, how it was checked and what a real portal would need, with links to the code and tests. The browser's own voice can read it, but only after Listen. A link ending in `?guide=on` opens the site with the guide on; `?guide=access` and `?guide=security` pick another tour. It's off by default, kept in memory, and never logged. The script is in `src/guide/stops.ts`; its evidence is in `docs/GUIDE-SCRIPT.md`.

## Your choices

- **Who can see your record:** Evelyn can turn off visits, messages, results, medicines, health summary or bills for Marcus, or stop all sharing. Sign out and back in as Marcus to see the difference. Lucas has the same page with three switches, for messages, results and medications, all off to start with. The clinic's teen privacy policy keeps visits, bills and immunizations open to Alicia, so those have no switch.
- **When results show:** right away (the default), or after a doctor has reviewed them. A waiting result is always mentioned and can be opened early.
- **Preferred pharmacy**, used for refills: pick a made-up one, or add your own and edit or remove it later. Check-in links here too. Nothing is checked with a real pharmacy.
- **Reminders (simulated):** by text, by email, both or none, with a preview of each. They never name a condition, test or medicine.
- **Message topics:** a new message starts with the 911 notice, then can suggest who to write to.

One rule in `src/choices.ts` and `canOpen` decides what a caregiver sees on Home, the family view, links, printing, downloads and share codes. Visit summaries, check-in and visit preparation mix several parts, so they need all of them shared. Choices stay in memory between sign-ins and reset when the page is reloaded.

## Home

Home lists what's new or needs doing for each person, most pressing first: unopened results, unread messages, check-in, renewals, follow-ups, bills and care reminders. Each line links to where it's done and goes away once it's handled. Someone with nothing new gets one line saying so. The rules are in `src/components/Todo.tsx`, and they follow the family access limits.

## Light and dark

The theme can be Auto (the default, which follows the device), Light or Dark. It can be changed on the sign-in page, in the top bar, in Settings and in the admin app, and it's kept in the browser. `public/theme.js` applies it before the page is drawn, so the other theme never flashes.

## Simulated connections

- **Video visit:** a device check, waiting room and call with a still picture and captions that move on when the patient chooses. It never asks for a camera or microphone. Patients can type instead of talking, and urgent words show the 911 or 988 notice.
- **Records from another hospital:** connect a made-up hospital and see its entries, each marked with where it came from. They stay separate, and anything this practice may not know about is pointed out. Only the patient or a child's parent can connect one.
- **Home readings:** a made-up blood pressure cuff and glucose meter, or type a number in. The page says nobody is watching, never says a number is fine, and shows the 911 notice for dangerous ones. The limits are in `src/readings.ts` and haven't been reviewed by clinicians.

Each can be turned off in the admin app.

## Test results in plain language

Patients often see lab results before their doctor does, and most portals still show the raw report written for clinicians. The Test results screen reads FHIR-shaped Observations and, for each result, says what the test measures, whether the number is in the lab's range, and what to do next. Reports a doctor hasn't reviewed yet say so. Any result can be booked for a follow-up through the normal appointments flow, and a tracker keeps it open (released, booked, visit done) until the visit is done; cancelling the visit reopens it. The parser skips anything that isn't a final, numeric, LOINC-coded result rather than show it wrong, and every explanation is rendered as plain text.

## Accessibility

The demo targets WCAG 2.1 AA. The test suite runs axe-core on every screen and the main form and error states, in English and Spanish, and checks colour contrast from the design tokens in both themes and in high contrast. Keyboard, focus, timing and reflow were checked by code review. For patients with low vision, blindness, or who are deaf or hard of hearing, there are display settings, read-aloud and easy-read notes, accommodation requests at booking, text and relay contact options, and alerts that never rely on sound. It hasn't had an independent audit or screen-reader testing yet; `docs/ACCESSIBILITY.md` lists what was and wasn't checked, and `docs/SCREEN-READER-TESTS.md` is the plan for screen reader testing.

## Care Team and maps

The Care Team page lists who looks after the open record, what each person helps with, and who to contact for what. Provider names across the portal carry a photo and link there. Upcoming in-person visits show the address, a simple map and links to Apple Maps, Google Maps and Waze. The maps are drawn in the page, not loaded from a map service, so no outside company learns that someone is looking at a clinic visit; the links hold only the clinic's address. The clinics and addresses are made up, in `src/data/places.ts`.

## Image credits

The profile photos are AI-generated pictures of fictional people who don't exist; any resemblance to a real person is coincidental. The current set is one image, `public/faces/patients.jpg`, whose embedded metadata says it was made with Google AI. The three provider photos are also AI-generated, in `public/faces/providers.jpg`: one row, left to right Dr. Amara Okafor, Dr. Lena Park and Dr. Nina Shah, with their own settings (`providerSprite`) in `src/data/photos.ts`.

## Changing the profile photos

All eight photos come from that one image, a sprite: a grid of 4 columns and 2 rows separated by thin white lines. The page shows each person's cell with CSS, centred on the face and zoomed out a little, so the image itself never needs cropping or resizing.

To change the faces, replace `public/faces/patients.jpg` with a new image in the same layout and in this order:

| | Column 1 | Column 2 | Column 3 | Column 4 |
|---|---|---|---|---|
| Top row | Jordan Rivera | Marcus Bell | Evelyn Bell | Alicia Moreno |
| Bottom row | Sofia Moreno (9) | Mateo Moreno | Lucas Moreno | Sofia Moreno (4) |

If the new image differs in size, grid, line width or backdrop colour, change the `sprite` settings at the top of `src/data/photos.ts`. That's the only place they're set: `width`, `height`, `columns`, `rows`, `gutter` (white line width), `inset`, `focusY` (how far down the cell the face sits), `zoom`, `feather` and `background` (the backdrop grey that fills the sides). A face that sits higher or lower than the rest can get its own `focusY` in the `photos` list below it. Run `npm test` afterwards: one test checks that every crop stays inside its own cell.

## About the live demo's security headers

The live demo runs on GitHub Pages, which can't send custom response headers. So the headers in `public/_headers` and `vercel.json` (HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cache-Control: no-store` and `frame-ancestors`) do **not** apply there. Only the Content Security Policy applies, as a `<meta>` tag added at build time, and a meta tag can't stop other sites framing the page. Deploy the same build to Netlify, Cloudflare Pages or Vercel to get the full set.

## Real vs simulated

The security logic is real code running in the browser: SHA-256 hash chaining, AES-GCM encryption through Web Crypto, constant-time code comparison, lockout, idle sign-out, masking with logged reveals. What's simulated is the back end: the code shows on screen instead of arriving by text, data lives in memory, and payments are simulated. To stand in for the clinic's server, a record that two people can open keeps its visits, messages, refill requests and payments after sign-out until the page is reloaded (`src/kept.ts`). See `SECURITY.md` for what a production build adds.

This is a demo, not a HIPAA-compliant system. Compliance also needs a covered back end, a business associate agreement with the host, and administrative and physical safeguards.
