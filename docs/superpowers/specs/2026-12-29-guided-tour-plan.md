# Guided tour: draft plan

**Status:** approved. All three tours are built, with 16 stops. Recordings and a tour of the admin app come later.

The Highlights are: One thing first, Easy-read notes, An AI helper with limits, 911 comes first, Access for everyone, and A log that shows tampering. All six work from Jordan's account, so nobody has to switch sign-ins. So does the Accessibility tour: Access for everyone, Definitions you can press, A chart in words, Ask once, Captions from the start, and Never lost on a long page. Security and privacy is What Marcus can see, Take your record with you, Check before you pay, A log that shows tampering, and Two children, one name; it starts as Evelyn and ends as Alicia, and keeps its place while the visitor changes account. Four kinds of access is on the sign-in page.

## The idea

Visitors turn on a guide, and small numbered buttons appear beside the parts of each page worth talking about, like the numbers on a museum audio guide. Pressing one tells the story of that part: what it does, why it was built that way and how it was checked. Visitors can wander and press what interests them, or follow a short tour in order.

It's for people looking at the work, such as hiring managers, designers, engineers and accessibility specialists. Patients wouldn't see it, so the guide is off until someone turns it on, and it never looks like part of the portal.

## What a visitor sees

1. **A way in.** "Take the guided tour" on the sign-in page and on "How it was built", plus a link that opens the site with the guide on, for a résumé or portfolio.
2. **Numbered buttons** beside a heading, in one color used nowhere else. Each is named for its stop, such as "Tour stop 3: Easy-read notes".
3. **A guide panel** at the bottom of the screen, which can be made small:

```
 Stop 3 of 8 · Test results                        [Make small] [Close]
 Easy-read notes
 Lab results often reach patients before their doctor calls...
 [Play]  [Previous]  [Next]   Speed: 1x     [How it was checked]
```

The words are always on screen, with the sentence being spoken highlighted. Nothing plays until the visitor presses Play or, during a tour, Next.

## What each stop says

About 45 seconds, or 110 words, in the same order each time:

1. **What you're looking at**, in one sentence.
2. **The problem** it solves for a patient.
3. **The decision:** what was chosen, and what was turned down.
4. **How it was checked.**
5. **What a real portal would need**, where the demo simulates something.

"How it was checked" opens links to the code, the test and the design document for anyone who wants more.

## The first stops

| Page | Stop | The story |
|---|---|---|
| Sign-in | Four accounts | Why one patient isn't enough to show how access works |
| Home | One thing first | Why the page leads with one item, and why a $0 balance looks calm |
| Home | Everyone in your care | Keeping two children with the same name apart |
| Results | Easy-read notes | Explaining a number without giving medical advice |
| Appointments | Get ready for your visit | A simulated AI, its limits, and why the 911 notice never animates |
| Messages | 911 first | Placing the safety notice before the first field |
| Medications | Definitions | Why terms open with a button, not a hover tip |
| Billing | Check before you pay | Preventing mistakes, and why there's no box for a card number |
| Health summary | Take your record with you | One rule for what can be printed, downloaded or shared |
| Your choices | What Marcus can see | Closing a hidden part on every page, not only in the menu |
| Settings | Text size and contrast | Building for access from the start, and what still needs human testing |
| Security | The activity log | How a changed entry gets caught |

## Three tours

- **Highlights:** 6 stops, about 5 minutes. The default.
- **Accessibility:** 6 stops. I'd build this one with the most care, since it's the main goal of your work.
- **Security and privacy:** 5 stops.

Next opens the right page and puts focus on the stop. If a stop needs another account, the guide says which one and why; it never signs anyone in or out on its own.

## The voice

| Option | Good | Not so good |
|---|---|---|
| **Your own recording** (recommended for Highlights) | It's your work in your voice, and it sounds the same everywhere | You record about 5 minutes, and again when the words change |
| **The browser's voice** (recommended to start, and for the rest) | Free, already used by "Read aloud", works in both languages | Quality varies by device, and some browsers have no voice |
| **A paid AI voice** | Sounds good and is easy to redo | Costs money, and it's a voice that isn't yours |

I'd build with the browser's voice first. Each stop can take a recording later, and falls back to the browser's voice, then to text alone.

## Accessibility

- **Everything spoken is written.** Someone who can't hear it, or has the sound off, misses nothing.
- **No clash with screen readers.** Opening a stop moves focus to its title and plays nothing, so two voices never talk at once unless the visitor presses Play.
- **Full control:** play, pause, stop and speed, by keyboard and touch. Escape closes the panel and returns focus to the numbered button.
- **Nothing gets covered.** The page scrolls clear of the panel, also on a phone and at 200% text.
- **Motion:** the usual ease-out opening, turned off by Reduce motion.
- **Automatic sign-out:** listening counts as being active. If the warning does appear, narration pauses so it can be heard.
- Same bar as every step: axe in five display modes, a keyboard-only run, both languages, and new screen reader scripts.

## Keeping it true

- Every claim in a stop must match the code or a document in the project. A test checks that each stop's button, page and links still exist, so a later change can't leave a stop pointing at nothing.
- Stops say "simulated" wherever the feature is.
- The stories about your experience and decisions need your words. I'd draft from the project's documents and mark anything I can't confirm for you to fill in, not guess.

## Building it

1. **The guide and the Highlights tour:** numbered buttons, the panel, the browser's voice, 6 stops, English and Spanish.
2. **The other stops and tours:** Accessibility, and Security and privacy.
3. **Your recordings**, and a short tour of the admin app if you want one.

Each is its own pull request, merged only when you approve. It starts after portal step 7, so stops aren't written for pages that are about to change.

## Left out on purpose

- **Autoplay or a pop-up tour on arrival.** People close these, and sound that starts by itself is an accessibility problem.
- **Dimming the page around a stop.** It gets in the way of exploring, and it's hard to do well at large text sizes.
- **Counting who listens.** The site has no trackers, and this shouldn't be the first.

## Decided

1. **Voice:** the browser's built-in voice to start. Recordings may replace it later.
2. **Timing:** after step 7.
3. **Main audience:** hiring managers, in plain words, with the technical detail one press away.
