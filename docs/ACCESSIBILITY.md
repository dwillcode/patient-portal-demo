# Accessibility statement

**Target:** WCAG 2.1 Level AA, on every screen of the demo, in light and dark themes.

**Status:** The demo was checked against WCAG 2.1 AA as described below, in English and Spanish, and every problem found was fixed. It has not had an independent audit, and it hasn't been tested with screen readers or by people with disabilities, so it doesn't claim full conformance. A step-by-step screen reader test script is ready in `docs/SCREEN-READER-TESTS.md`; it hasn't been run yet.

## What was checked

| Check | How | Where |
|---|---|---|
| Automated rules for WCAG 2.0 and 2.1 A and AA, plus axe best practices | axe-core 4.10 in jsdom, run in the test suite on every screen of every record that each of the three demo accounts can open (including the record switcher, the whose-record banner and the limited-access screen), and on sign-in, the code step, a wrong-code error, all nine portal screens, the results screen with a follow-up form open, the booking form with an error, the compose form with errors, and a revealed identifier | `src/a11y.test.tsx`, `src/a11y-personas.test.tsx`, `src/a11y-es.test.tsx` (the same checks in Spanish for every account, record and screen) |
| Colour contrast (1.4.3, 1.4.6, 1.4.11) | Ratios worked out from the colour tokens in `styles.css` for both themes: text at 4.5:1 or more, focus rings and form-field borders at 3:1 or more. The high-contrast setting is checked to 7:1 for body text (the AAA level). axe's own contrast rule can't run without a real browser, so this test stands in for it | `src/contrast.test.ts` |
| Keyboard order, focus and focus visibility (2.1.1, 2.1.2, 2.4.3, 2.4.7) | Code review: every control is a native button, link or form field; focus moves to the page heading on each screen change; a skip link; the timeout dialog keeps focus inside it and the page behind it is made inert | `App.tsx`, `styles.css` |
| Headings, landmarks and page titles (1.3.1, 2.4.2, 2.4.6) | Code review plus axe: one `h1` per screen, report headings wrap their expand buttons, banner, navigation and main landmarks, and a page title for each screen | all views |
| Names, labels and errors (1.3.1, 3.3.1, 3.3.2, 4.1.2) | Code review plus axe: every field has a visible label; invalid fields are marked `aria-invalid`; errors are shown as text and announced | forms |
| Record switching (2.1.1, 3.2.2, 4.1.3) | Code review plus tests: the switcher is a button that opens a list of buttons (a native select can't show photos). Arrow keys move through the list, Escape closes it and returns focus to the button, and nothing changes until a person is pressed. The switch is announced in a live region, focus moves to the new page heading, and the page title names whose record it is | `App.tsx`, `personas.test.tsx` |
| Photos (1.1.1) | Next to a name, the photo is marked decorative so screen readers don't read the name twice. On the health summary, where it stands alone, it is an image (`role="img"`) with a text alternative naming the person and the date of the new-patient visit. The photos are drawn from one sprite image with CSS, and `forced-color-adjust: none` keeps them visible in Windows high-contrast mode | `components/Avatar.tsx` |
| Status messages (4.1.3) | Code review: confirmations use a polite live region, errors use alerts | toasts, forms |
| Timing (2.2.1) | Code review: a warning appears 30 seconds before automatic sign-out with a one-press "Stay signed in" (Escape works too), and the timeout can be set from 1 to 60 minutes in Settings, more than ten times the 5-minute default | `App.tsx`, `security/idle.ts` |
| Reflow at 320 px (1.4.10) | CSS review: single-column layouts below 900 px, a Menu button in place of the side navigation, stacked tables on phones. The access log and headers tables scroll sideways as data tables, and those scroll areas can be reached by keyboard | `styles.css` |
| Forms, focus and errors in check-in and rescheduling (2.4.3, 2.4.11, 3.3.1, 3.3.3) | Pressing Next with questions unanswered moves focus to a list of them, and each entry takes you to its question. Each step, moved visit or waitlist message takes focus when it appears, so focus is never lost. Checked in Chromium with axe (WCAG 2.2 AA and best practices, contrast included) in light, dark, high contrast and 320 px modes, and with a keyboard only. The sidebar menu scrolls on short or zoomed windows, and focused controls stay clear of the top bar and pop-up messages | `views/CheckIn.tsx`, `components/VisitActions.tsx`, `before-visit.test.tsx` |
| Visit summaries and doctors' notes (1.3.1, 2.4.4, 3.1.2, 3.1.3) | Next steps are a numbered list, and each link is read with the step it belongs to. The note is marked as English on a Spanish page, and its definitions as Spanish, so a screen reader switches voice. Hard terms have definitions, which print as a list on paper. Print is black on white in every display mode. Checked with axe in five display modes and with a keyboard only | `views/VisitSummary.tsx`, `styles.css`, `after-visit.test.tsx` |
| Motion (2.2.2, 2.3.1, 2.3.3) | Charts animate once on load: the A1c line draws in, its points fade in, and each result's range bar grows with its marker sliding into place, all in under a second, with no flashing. Charts animate only when neither the device's reduced-motion setting nor the portal's Reduce motion switch asks for less motion; otherwise they show the finished chart at once. The chart's full data is in its text alternative from the first moment, so screen readers never wait for an animation. The timeout warning has a slow glow, which the same settings turn off. Content that opens or closes eases over 0.2 seconds or less, and hover and selected colors fade in 0.15 seconds, all with ease-out; the same settings turn these off. Closing content can't be focused or pressed. The 911 notice in visit preparation always appears at once. Tests cover both modes | `views/Results.tsx`, `store.tsx`, `styles.css`, `features.test.tsx`, `components/Reveal.tsx`, `reveal.test.tsx` |
| Use of colour (1.4.1) | Status is always written in words ("High", "Booked"); colour only repeats it | badges, results |
| Language of page and parts (3.1.1, 3.1.2) | The `lang` attribute on the page follows the language setting (English or Spanish); each option in the language picker is marked with its own language | `i18n/index.tsx`, `components/LanguagePicker.tsx` |
| Resize text (1.4.4) | Settings has text sizes from 100% to 200%. All font sizes are in rem, so they also follow the browser's own text size | `prefs.ts`, `styles.css` |
| Target size (2.5.5, AAA) | Buttons, links in lists and form fields are 44 px tall or more. The Larger buttons and links setting raises them to about 52 px | `styles.css` |
| Collapsible sidebar (2.1.1, 4.1.2) | A real button with `aria-expanded` and `aria-controls`; when collapsed, each link keeps its full name for screen readers and shows it as a tooltip. The choice is remembered for the session. Phone widths keep the Menu button instead | `App.tsx`, `features.test.tsx` |
| Visual alerts | Nothing in the portal uses sound. New messages show as counts in the navigation and the tab title; the timeout warning is a dialog with a glowing border and also changes the tab title | `App.tsx` |
| Deaf and hard-of-hearing patients | Booking asks about a sign language or spoken-language interpreter, live captions for video visits, and text-only contact, and the visit shows what was asked for. Every clinic phone number has a text number, relay (711) and secure messaging beside it | `views/Appointments.tsx`, `components/ui.tsx` |
| Reading support | Each result note can be read aloud with the browser's built-in voice in the page's language, and an easy-read version gives three short sentences per result | `components/ui.tsx`, `fhir/explain.ts` |
| Home tiles and deep links (2.4.3, 2.4.4, 2.5.3, 4.1.2) | Each Home tile and family-view row is one link with nothing interactive inside it, and shows its action ("Read message", "View result", "Book a visit"). Its accessible name starts with that action, then the person's name, then every word shown on it, so speech-input users can say what they see. A tile about one item links straight to it (`#messages/t1`, `#results/<report>`), and on arrival focus moves to that item's heading rather than the top of the page; a missing item falls back to the page title. Photos on tiles are decorative because the name is in the link text. Tests check the names, the focus and axe on the linked pages in English and Spanish | `components/Tile.tsx`, `nav.ts`, `deeplinks.test.tsx` |

## Known gaps

- Not yet tried with NVDA, JAWS, VoiceOver or TalkBack. The test script in `docs/SCREEN-READER-TESTS.md` is the plan for that.
- The Spanish is a demo translation. A real deployment would have it reviewed by qualified medical translators, and the easy-read notes reviewed with patients.
- Read-aloud depends on the voices installed on the device; some browsers have no Spanish voice by default.
- Not yet looked at in real browsers at 320 px wide or 400% zoom; reflow was checked from the CSS only.
- Stacked phone tables use CSS that some browsers have historically read as non-table content.
- The demo has not been user-tested with people with disabilities.

## Run the checks

```bash
npm test
```
