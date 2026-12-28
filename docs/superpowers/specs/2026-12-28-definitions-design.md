# Definitions for abbreviations and terms

**Why:** the portal uses terms such as A1c, mg/dL and PCV20 without saying what they mean.

**Approaches**
- A button on each term that opens its definition, plus a Glossary page. Picked: works by mouse, touch, keyboard and screen reader, where the reader is.
- `<abbr title>`: only shows on mouse hover, so it fails touch and keyboard.
- A Glossary page alone: makes people leave what they're reading.

**Rules**
- The button has a dotted underline. Click, tap, Enter or Space opens the definition; Escape, moving on or tapping elsewhere closes it. Screen readers announce it.
- A term is marked once per section.
- "DOB" is spelled out instead of defined. The record button in the top bar says "Born ..." so the bar stays on one line.
- Terms inside links, buttons, charts and messages can't hold a button. The Glossary page covers them, and the Billing column labels on phones, which come from the stylesheet.
- Test names reuse the result notes' wording.
- English and Spanish. `src/terms.test.tsx` fails if an abbreviation on screen has no definition.

**Not included:** review by a clinician and a medical translator, which a real clinic would need.
