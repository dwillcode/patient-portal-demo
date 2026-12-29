# Portal features: research and plan

**Status:** approved, with one change: anything that would need a paid or outside service is simulated instead of left out. Steps 1 to 7 are built.

## The short version

The demo is already strong on access for family members, plain-language results, accessibility and safety. Its biggest gaps are around the visit itself: patients can't check in online, move a visit, ask for an earlier time, or read what happened afterwards. The plan fills those first, then record sharing, bills and personal choices, in seven steps that can each go live alone.

## Which three systems

Epic (MyChart), Oracle Health and MEDITECH hold the largest shares of US acute care hospitals: 43.7%, 21.9% and 14.7% in [KLAS's 2026 report](https://fiercehealthcare.com/health-tech/epic-continues-grow-ehr-market-share-it-makes-gains-small-health-systems). That ranks hospitals, not small practices like the one in this demo. athenahealth, which serves practices, was checked as a comparison and offers much the same set: [results, messages, self-scheduling and self check-in](https://www.athenahealth.com/patientapp-help).

## What they offer, next to the demo

"Not found" means the research didn't turn it up, not that the system lacks it. Most features are switched on by each health system, so patients of the same system can see different things.

| Feature | Epic MyChart | Oracle Health | MEDITECH | Demo today |
|---|---|---|---|---|
| Book and cancel visits | [Yes](https://www.mychart.org/l/en-us/explore/) | [Yes](https://docs.oracle.com/en/industries/health/health-patient-portal/pp-release-notes/december-2025-25-10-1.html) | [Yes](https://ehr.meditech.com/ehr-solutions/patient-engagement) | Yes |
| Reschedule | Yes | [Yes](https://docs.oracle.com/en/industries/health/health-patient-portal/pp-release-notes/december-2025-25-10-1.html) | Not found | **No** |
| Online check-in with forms | [Yes](https://www.emoryhealthcare.org/patient-portal/epic/mychart-faq), up to 7 days ahead | [Yes](https://docs.oracle.com/en/industries/health/health-patient-portal/hppug/toc.htm) | [Yes](https://home.meditech.com/en/d/mktcontent/otherfiles/patientconnectupdates.pdf) | **No** |
| Waitlist for an earlier time | [Yes](https://wexnermedical.osu.edu/blog/digital-waitlist-fastpass) | [On its roadmap](https://www.oracle.com/webfolder/community/oraclehealth/roadmaps/3220827652_US%20Based.pdf) | Not found | **No** |
| Visit summary and doctor's notes | [Yes](https://apps.apple.com/us/app/mychart/id382952264) | Not found | Not found | **No** |
| Test results | Yes | Yes | [Yes](https://ehr.meditech.com/support/meditech-mhealth) | Yes, in plain language |
| Secure messages | Yes | Yes | Yes | Yes |
| Medicines and renewals | [Yes](https://apps.apple.com/us/app/bronson-mychart/id1487250949) (one health system's app) | Not found | [Yes, with a choice of pharmacy](https://home.meditech.com/en/d/patientportalmaterials/pages/customizationpptions.htm) | Partly: no choice of pharmacy |
| Download or share the record | [Yes, with a temporary share code](https://www.mychart.org/Help/data-sharing-medical-records) | [Yes, as PDF or XML](https://docs.oracle.com/en/industries/health/health-patient-portal/hppug/download-or-share-health-record.html) | [Download](https://home.meditech.com/en/d/cstrainingresources/otherfiles/allebbpperformanceparameterexpanse.pdf) | **No** |
| Family and caregiver access | Yes | Yes, and the patient [chooses what each person sees](https://docs.oracle.com/en/industries/health/health-patient-portal/hppug/toc.htm) | [Yes](https://blog.meditech.com/how-myhealth-elevates-the-patient-experience) | Yes, but the patient can't change it |
| Bills | [Pay, or set up a payment plan](https://www.mychart.org/l/en-us/help/billing/) | Pay | View charges; [pay by text](https://home.meditech.com/en/d/mktcontent/otherfiles/patientconnectupdates.pdf) | View only |
| Price estimates | [Yes](https://apps.apple.com/us/app/mychart/id382952264) | Not found | Not found | **No** |
| Video visits | Yes | Not found | [Yes](https://home.meditech.com/en/d/mktcontent/otherfiles/virtualcareflyer.pdf) | Can be booked, not joined |
| AI helper | [Emmie](https://www.epic.com/software/emmie) | [Yes](https://www.oracle.com/news/announcement/oracle-health-ai-powered-patient-portal-generally-available-2026-08-12/) | Not found | Simulated: visit preparation, and a helper for using the portal |

## Best practices, and how the demo does

| Practice | Evidence | Demo |
|---|---|---|
| Put the most used things first | Of people who used a portal in 2024, [90% viewed test results, 80% notes, 79% messaged and 77% scheduled](https://www.healthcareitnews.com/news/more-patients-accessed-their-medical-records-online-2024) | Three of the four. **Notes are missing** |
| Offer tasks people can finish themselves | The federal playbook calls features like self-scheduling [the most effective way to encourage use](https://playbook.healthit.gov/playbook/pe/full/) | Partly |
| Plain language, numbered steps, no jargon | [Federal playbook](https://playbook.healthit.gov/playbook/pe/chapter-3/) | Done: explanations, glossary, easy-read |
| Release results at once, but let patients choose | About [96% of 8,139 patients](https://pmc.ncbi.nlm.nih.gov/articles/PMC10028486/) wanted results right away. Patients are [rarely offered a choice](https://healthit.gov/blog/ai-ml/from-immediate-access-to-meaningful-delivery-a-patient-centered-approach-to-delivering-test-results/) | Released at once. **No choice** |
| Separate, limited access for family, with teen privacy | [No agreed standard for teens](https://pmc.ncbi.nlm.nih.gov/articles/PMC10371408); limits by type of information are common | Done, with a teen example. **The patient can't adjust it** |
| Say who answers messages and how soon | [Family medicine guidance](https://www.aafp.org/fpm/2023/0700/patient-messages) | Reply time shown. **No help choosing who to write to while writing** |
| Meet WCAG 2.1 AA | The federal rule's dates [moved back a year](https://www.federalregister.gov/documents/2026/05/11/2026-09266/extension-of-compliance-dates-for-nondiscrimination-on-the-basis-of-disability-accessibility-of-web), to 2027 and 2028 | Built to it. Still needs a person to test with a screen reader |

## The plan

Sizes are relative to work already done: small is like the balance and hero changes, medium is like the glossary, large is like visit preparation.

### Step 1: Before the visit (large)
- **Check in online** (opens 30 days ahead in the demo, because its visits are weeks away): confirm contact details and insurance, review medicines and allergies, answer a few questions, and sign a sample form. People can stop and come back. Changes go to the clinic to review and don't rewrite the record. Not offered on a teen's limited record, because some answers are private.
- **Reschedule** a visit, keeping its reason and interpreter requests. The old time is only given up once the new one is confirmed.
- **Ask for an earlier time.** A button marked "Demo" plays an offer; accepting swaps the visit and declining keeps it.
- **Add to calendar.** The file says "Appointment" and the time and place, without the reason or doctor, because other people often see calendars.
- Done when: Home shows "Check in" for a visit that's due, and all of it works for Marcus on Evelyn's record.

### Step 2: After the visit (medium)
- **Visit summary** for each past visit: why you came, what was decided, and numbered next steps that link to booking, medicines or messages.
- **Doctor's notes** under the summary, with glossary terms marked. The notes stay in the doctor's words.
- **Print view** for both.
- Done when: every completed visit has a summary, and Lucas's stay hidden from his parent.

### Step 3: Take your record with you (medium)
- **Download** all or part of the record as a printable page or a FHIR file, with a warning that a downloaded file is no longer protected by the portal.
- **Share code** for another doctor: simulated, shows what they would see, ends after a set time and can be stopped early.
- Done when: every download and share is in the access log, and limited access never includes hidden sections.

### Step 4: Clearer bills (medium)
- **Estimate** for common visits, marked as an estimate and not a bill.
- **Payment plan preview:** choose a number of months and see the amounts.
- **Simulated payment:** pay in full or start a plan with a made-up saved card, and get a receipt. A caregiver can pay in full but not start a plan, because a plan is an agreement by the person who owes. There's no box to type a card number in, so nobody enters a real one.

### Step 5: Your choices (medium)
- **Results timing:** see results right away (the default) or wait until the doctor has reviewed them. Either can be changed at any time.
- **What each person can see:** Evelyn's account isn't one of the three sign-ins, so this needs either a fourth demo account or a view-only example. Recommended: the fourth account.
- **Preferred pharmacy**, used for refills.
- **Reminders** by text, email or neither, with a simulated phone showing what would arrive. Previews never name a condition, test or medicine.
- **Message topics** that suggest who to write to, such as billing or refills, with 911 shown first.

### Step 6: Simulated connections (large)
- **Video visit:** a waiting room, a device check and a call screen with a still picture and captions. It never asks for the camera or microphone.
- **Records from another health system:** connect a made-up hospital and see its entries, each marked with where it came from.
- **Home readings:** a made-up blood pressure cuff and glucose meter. The page says nobody watches the readings live, and a dangerous reading shows the 911 notice.

### Step 7: Simulated AI helper (large)
- Answers a set list of questions about finding things, visits, bills and what words mean, with links to the right page.
- The rules already built for visit preparation apply: the accuracy and 911 notices always show, typed text is checked for urgent words first, and questions about specific results or medicines go to the practice.
- When it has no written answer it says so and offers a message to the practice.

### In every step
- English and Spanish, linked names, glossary terms, ease-out motion that Reduce motion turns off, phone sizes and 200% text.
- New admin switches for check-in, the waitlist and estimates. Turning one off must not lose what a patient is typing.
- Family access limits, an access log entry for every action, and tests for both.
- A pull request each, merged only when approved.

## Rules for anything simulated

- It's labeled "Simulated" where it's used, not only on the About page.
- It contacts no outside service and never asks for real card numbers, camera, microphone or phone access.
- It uses the same made-up people and records as the rest of the demo.
- The access log records it like the real thing.
- The code sits in one place, so a live service could replace it.

## Limits of this research

- The environment blocks most of these sites, so findings come from search summaries of the linked pages, not a full read of each. Check a figure at its source before quoting it to a client.
- Much of the feature information is the vendors' own, and some MEDITECH material is old and undated.
- The 79% and 77% figures come from news coverage of the federal survey, not the report itself.
