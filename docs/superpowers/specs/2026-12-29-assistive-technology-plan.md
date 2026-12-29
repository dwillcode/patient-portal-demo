# Plan: fixing what deaf, hard-of-hearing, blind and low-vision patients complain about

**Status:** parts 1 and 2 are live. Part 3 is built, except the ASL videos themselves, which need a fluent Deaf signer.

## In short
- The most reported problem is getting at their own information. In an American Foundation for the Blind survey, [78% of people who read results and records online had trouble at least some of the time](https://www.afb.org/research-and-initiatives/research/fact-sheets/healthcare).
- For deaf patients, the most reported problems are being made to phone, and having to ask for an interpreter again and again.
- The portal already covers most screen reader complaints in its code. Its biggest gaps are for deaf and hard-of-hearing patients.
- I'd build three parts, starting with saved communication needs and ways to reach the clinic without calling.

## What people complain about

"Portal today" comes from reading the code and the automated and keyboard checks. It hasn't been tested with a screen reader or with disabled patients.

### Blind and screen reader users
| Complaint | Evidence | Pattern that solves it | Portal today |
|---|---|---|---|
| Can't get at results and records | 78%, above. In a [small Swedish study](https://www.diva-portal.org/smash/get/diva2:1601100/FULLTEXT01.pdf) of 8 people, all of them could finish only 3 of 8 telehealth tasks | Real headings, lists and links, with no dead ends | Covered |
| CAPTCHA | [The worst problem in WebAIM's survey](https://webaim.org/projects/screenreadersurvey10/) of 1,539 people | One-time codes or passkeys | Covered: a code, no CAPTCHA |
| Menus and dialogs that don't act as expected, and screens that change without warning | High on the same list | Standard controls, focus that moves on purpose, spoken updates | Covered |
| Links and buttons that don't say what they do | High on the same list | Name the action, the person and the subject | Covered, now including follow-ups |
| Charts with no text version | [A survey of 156 people](https://www.jmir.org/2023/1/e43917) found health trackers rely on charts with too little text | A one-sentence summary and a real table | **Partly:** the A1c chart has a spoken list of values, but no table |
| Kiosks and waivers they can't use alone | [AFB: no speech, so people ask strangers for help](https://www.afb.org/research-and-initiatives/bdis-series/barriers-digital-inclusion-2) | Check in and sign at home | Covered by online check-in |
| Documents that can't be read | Known pattern; I found no portal-specific figure | Web page first, plus large print and plain text | **Partly:** a web page, print and a data file; no large print or plain text |

### Low-vision users
| Complaint | Evidence | Pattern that solves it | Portal today |
|---|---|---|---|
| Can't enlarge text | [KFF Health News on the VA's records system](https://kffhealthnews.org/news/article/va-electronic-record-system-blind-visually-impaired/) | Text to 200%, zoom without sideways scrolling | Covered |
| Losing their place when magnified | [W3C's "soda straw" story](https://www.w3.org/WAI/GL/low-vision-a11y-tf/wiki/User_stories_-_use_cases) | Keep a label, its value and its button close together | **Partly:** some rows put the status and button at the far right |
| Poor contrast | [91% called contrast very or somewhat important](https://webaim.org/projects/lowvisionsurvey/) (2013, 216 people) | High contrast, and support for the device's own colors | **Partly:** has its own high contrast and dark themes; Windows contrast themes aren't checked |
| Cluttered pages | [Many use their browser's reader view](https://webaim.org/projects/lowvisionsurvey2) (2018, 248 people) | Adjustable spacing and a calmer layout | **Gap:** no line, letter or width settings |

### Deaf and hard-of-hearing users
| Complaint | Evidence | Pattern that solves it | Portal today |
|---|---|---|---|
| Having to phone, and staff hanging up on relay calls | [The FCC says people mistake relay calls for telemarketing](https://www.fcc.gov/consumers/guides/telecommunications-relay-service-trs) | Text, message or book online wherever a phone number appears | **Gap:** the full contact card has text and relay, but many buttons elsewhere offer only a call |
| Asking for an interpreter every time, and staff not knowing how | [A patient told CBS News they had to phone to ask](https://www.cbsnews.com/amp/news/covid-pandemic-deaf-patients-need-effective-communication) | Save it once, apply it to every visit, show whether it's confirmed | **Gap:** asked again at each booking, with no confirmation |
| Poor video interpreting and video visits | [Over half were unhappy with video interpreting](https://www.sciencedirect.com/org/science/article/pii/S2369252919000048). [Over half of deaf telehealth users had trouble](https://pmc.ncbi.nlm.nih.gov/articles/PMC9982136/) | Patient, doctor and interpreter all visible; captions and typing | **Partly:** captions and typing, but no interpreter on screen |
| Written English that's hard to follow, as a second language after ASL | [ASL with captions helped people with less schooling](https://socgen.ucla.edu/2016/10/13/2016-christina-palmer-janet-sinsheimer-et-al-bilingual-approach-to-online-cancer-genetics-education-for-deaf-american-sign-language-users-produces-greater-knowledge-and-confidence-than-e/) more than English alone | Short sentences, definitions and ASL video | **Partly:** easy-read results and a glossary; no ASL |

## What I'd build

### Part 1: Reach me my way
- **Communication needs, saved once** in Your choices: interpreter, captions, text or message only, large print, and a note to staff.
- **Applied everywhere:** already chosen when booking, and shown to staff in messages, check-in and visits. Anyone can change them for one visit.
- **Interpreter status:** requested, then confirmed with a simulated name. If it isn't confirmed, a button messages the clinic.
- **No call-only buttons:** each one also offers a text, and a message where the account allows it. Someone who chose "no calls" sees those first. 911 and 988 already offer texting.

### Part 2: Results and records people can read
- **"Show as a table"** on the A1c chart, with one sentence saying which way it's going.
- **Large print and plain text** when taking the record out of the portal. Plain text also suits braille displays.
- **Read aloud and easy read** on visit summaries too, not only results.
- **Reading settings:** line and letter spacing, and a narrower page.
- **Device contrast themes:** check every page and fix anything that disappears.
- **Closer rows:** keep each status and button near its label when text is large.

### Part 3: Video visits and feedback
- **Interpreter on screen** in the simulated call, with a choice of who is largest and bigger captions.
- **"Report an accessibility problem"** on every page. It notes the page but no health details, and offers a reply by text or message.
- **A place for ASL videos,** with captions and a transcript. The videos have to be made by a fluent Deaf signer. I wouldn't use AI-made signing, so until then the page would say none is available.

### In each part
English and Spanish, family access limits, access log entries, admin switches where they make sense, tests, the browser accessibility checks, and new screen reader test steps. One pull request each.

## Suggested order
Part 1 first, because those are the largest gaps. Then Part 2, the guided tour and Part 3. The tour can then reuse the reading settings.

## How we'd know it worked
- An interpreter or "no calls" choice is entered once and appears on every later visit.
- No page leaves a phone call as the only way to reach the clinic, checked by a test on every page.
- Every chart value can be read from a table.
- Best evidence: at least five patients who use this technology each try to book a visit, read a result and ask for an interpreter. Automated checks can't replace that.

## Limits of this research
- This environment blocks the source sites, so I worked from search summaries and read none of these pages in full. Check a figure at its source before quoting it.
- The AFB survey had [398 people](https://afb.org/research-and-initiatives/bdis-series/barriers-digital-inclusion-survey/executive-summary) in late 2022, but fewer may have answered the health questions. The video interpreting and telehealth studies are from 2019 and the pandemic.
- I found no study of deaf patients using a patient portal. Those rows come from telehealth, phone and interpreter research.
- The federal health rule asks for [WCAG 2.1 AA, now due May 11, 2027 for larger organizations](https://www.hhs.gov/press-room/hhs-extends-mobile-and-web-accessibility-deadline.html). Several complaints here go beyond that standard.
