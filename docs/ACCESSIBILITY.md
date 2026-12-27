# Accessibility statement

**Target:** WCAG 2.1 Level AA, on every screen of the demo, in light and dark themes.

**Status:** The demo was checked against WCAG 2.1 AA as described below, and every problem found was fixed. It has not had an independent audit, and it hasn't been tested with screen readers or by people with disabilities, so it doesn't claim full conformance.

## What was checked

| Check | How | Where |
|---|---|---|
| Automated rules for WCAG 2.0 and 2.1 A and AA, plus axe best practices | axe-core 4.10 in jsdom, run in the test suite on every screen of every record that each of the three demo accounts can open (including the record switcher, the whose-record banner and the limited-access screen), and on sign-in, the code step, a wrong-code error, all nine portal screens, the results screen with a follow-up form open, the booking form with an error, the compose form with errors, and a revealed identifier | `src/a11y.test.tsx`, `src/a11y-personas.test.tsx` |
| Colour contrast (1.4.3, 1.4.11) | Ratios worked out from the colour tokens in `styles.css` for both themes: text at 4.5:1 or more, focus rings and form-field borders at 3:1 or more. axe's own contrast rule can't run without a real browser, so this test stands in for it | `src/contrast.test.ts` |
| Keyboard order, focus and focus visibility (2.1.1, 2.1.2, 2.4.3, 2.4.7) | Code review: every control is a native button, link or form field; focus moves to the page heading on each screen change; a skip link; the timeout dialog keeps focus inside it and the page behind it is made inert | `App.tsx`, `styles.css` |
| Headings, landmarks and page titles (1.3.1, 2.4.2, 2.4.6) | Code review plus axe: one `h1` per screen, report headings wrap their expand buttons, banner, navigation and main landmarks, and a page title for each screen | all views |
| Names, labels and errors (1.3.1, 3.3.1, 3.3.2, 4.1.2) | Code review plus axe: every field has a visible label; invalid fields are marked `aria-invalid`; errors are shown as text and announced | forms |
| Record switching (2.1.1, 3.2.2, 4.1.3) | Code review plus tests: the switcher is a button that opens a list of buttons (a native select can't show photos). Arrow keys move through the list, Escape closes it and returns focus to the button, and nothing changes until a person is pressed. The switch is announced in a live region, focus moves to the new page heading, and the page title names whose record it is | `App.tsx`, `personas.test.tsx` |
| Photos (1.1.1) | Next to a name, the photo is marked decorative so screen readers don't read the name twice. On the health summary, where it stands alone, it is an image (`role="img"`) with a text alternative naming the person and the date of the new-patient visit. The photos are drawn from one sprite image with CSS, and `forced-color-adjust: none` keeps them visible in Windows high-contrast mode | `components/Avatar.tsx` |
| Status messages (4.1.3) | Code review: confirmations use a polite live region, errors use alerts | toasts, forms |
| Timing (2.2.1) | Code review: a warning appears 30 seconds before automatic sign-out with a one-press "Stay signed in" (Escape works too), and the timeout can be lengthened on the Security page | `App.tsx`, `security/idle.ts` |
| Reflow at 320 px (1.4.10) | CSS review: single-column layouts below 900 px, a Menu button in place of the side navigation, stacked tables on phones. The access log and headers tables scroll sideways as data tables, and those scroll areas can be reached by keyboard | `styles.css` |
| Motion (2.3.3 best practice) | The only transition is a border colour on hover, and it's turned off under reduced-motion settings | `styles.css` |
| Use of colour (1.4.1) | Status is always written in words ("High", "Booked"); colour only repeats it | badges, results |

## Known gaps

- Not yet tried with NVDA, JAWS, VoiceOver or TalkBack.
- Not yet looked at in real browsers at 320 px wide or 400% zoom; reflow was checked from the CSS only.
- Stacked phone tables use CSS that some browsers have historically read as non-table content.
- The demo has not been user-tested with people with disabilities.

## Run the checks

```bash
npm test
```
