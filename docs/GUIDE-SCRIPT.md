# Guided tour: script notes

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
