# Guided tour: script notes

Three tours: **Highlights** (stops 1 to 6 below), **Accessibility** (stop 5, then 7 to 11) and **Security and privacy** (12, 13, 14, 6, 15). Stop 16 is on the sign-in page.

The words are in `src/guide/stops.ts`, in English and Spanish. This page lists the evidence for each stop and the gaps only you can fill. The live tour never shows these gaps.

**To add your words:** answer a question in a sentence or two, and it goes into that stop's "The problem" or "The decision". Nothing about your experience has been guessed.

## 1. One thing first

- **Evidence:** Order and handling of the list: `src/home.test.tsx`. Calm $0 balance: `src/bills.test.tsx`. Headline written by hand: `highlight` in `src/data/households.ts`.
- **Your words needed:** Did you see patients or clients struggle with a crowded home page at InteliChart? What happened?

## 2. Easy-read notes

- **Evidence:** Explanation for every test, unknown tests: `src/fhir/fhir.test.ts`. Read aloud: `src/features.test.tsx`. Results before the doctor calls: `docs/CASE-STUDY.md`.
- **Your words needed:** What have you seen patients do when a lab result arrives with no explanation?

## 3. An AI helper with limits

- **Evidence:** Notices, urgent words and the blocked medicine: `src/visit-prep.test.tsx`. What a live version needs: the visit prep design.
- **Your words needed:** Why did you want the AI limited this way? Is there a moment in your work that shaped it?

## 4. 911 comes first

- **Evidence:** 911 before the first question, topic suggestions: `src/choices.test.tsx`. Encrypted drafts: `src/views/Messages.tsx`.
- **Your words needed:** Have you worked on a secure messaging feature where urgent messages were a risk?

## 5. Access for everyone

- **Evidence:** Every screen, both languages: `src/a11y.test.tsx`, `src/a11y-es.test.tsx`. No call-only page: `src/needs.test.tsx`. Not yet tested by people: `docs/ACCESSIBILITY.md`, Known gaps.
- **Your words needed:** Why is accessibility the main goal of your work? What did owning the WCAG 2.1 AA bar during the ONC certification teach you?

## 6. A log that shows tampering

- **Evidence:** Edited and deleted entries: `src/security/security.test.ts`. Server storage: `docs/THREAT-MODEL.md`.
- **Your words needed:** Has a client or auditor ever asked you to prove who viewed a record?

## 7. Definitions you can press

- **Evidence:** Every abbreviation defined in both languages, announced, Escape: `src/terms.test.tsx`. Why a button: the definitions design.
- **Your words needed:** Have you watched someone stop at a medical word on a portal? What did they do?

## 8. A chart in words

- **Evidence:** Sentence and table: `src/reading.test.tsx`. Not yet tried with a screen reader: `docs/SCREEN-READER-TESTS.md`.
- **Your words needed:** Have you worked on a chart that some patients couldn't use?

## 9. Ask once

- **Evidence:** Entered once and shown on every visit, never named in the log: `src/needs.test.tsx`.
- **Your words needed:** Have you heard from a patient or clinic about an interpreter who wasn't there?

## 10. Captions from the start

- **Evidence:** Whole call, no camera or microphone request, urgent words: `src/connections.test.tsx`.
- **Your words needed:** What did you learn about telehealth and access at work, if you worked on it?

## 11. Never lost on a long page

- **Evidence:** Sizes and what stays on screen: `src/sticky.test.tsx`, and the browser checks listed in `docs/ACCESSIBILITY.md`.
- **Your words needed:** This came from your own feedback on the menu. Do you want the tour to say so?

## 12. What Marcus can see

- **Evidence:** Every part off, every page opened as Marcus: `src/choices.test.tsx`. Server rule: `docs/THREAT-MODEL.md`.
- **Your words needed:** Have you seen a family need to share only part of a record?

## 13. Take your record with you

- **Evidence:** A teen's private parts left out, copies logged: `src/take-record.test.tsx`. Password again: `docs/THREAT-MODEL.md`.
- **Your words needed:** Did you work on record downloads or sharing? What did patients use them for?

## 14. Check before you pay

- **Evidence:** Check step, balance updated, no plan for a caregiver: `src/bills.test.tsx`. Payment company: `docs/THREAT-MODEL.md`.
- **Your words needed:** Have you seen patients pay the wrong bill, or give up on paying online?

## 15. Two children, one name

- **Evidence:** Same-name children and the teen record: `src/personas.test.tsx`. Consent forms: `docs/CASE-STUDY.md`.
- **Your words needed:** Have you seen a mix-up between two patients with the same name, or built something to prevent one?

## 16. Four kinds of access

- **Evidence:** Every screen of every account: `src/a11y-personas.test.tsx`. Server checks: `docs/THREAT-MODEL.md`.
- **Your words needed:** Why did you want the demo to show families, and not one patient?
