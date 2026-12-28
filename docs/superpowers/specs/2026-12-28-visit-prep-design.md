# Get ready for your visit, with a simulated AI

**Status:** waiting for approval. Nothing is built.

**Why:** show clients what a live AI assistant would do in a patient portal, using made-up data and no paid service. It gathers what matters for an upcoming visit into a short list the patient edits and sends to the doctor.

**Not a goal:** a general chatbot, explaining or judging results, diagnosis, medicine advice, or proof of how a real model performs.

## Approaches
- **Simulated AI behind a swappable connection.** Picked: shows the full experience, and the checks around it are real code that a live model would also go through.
- **Fixed rules only:** useful, but doesn't show what AI adds.
- **Live model now:** needs a server, a paid key, and privacy and safety work first.

## Safety rules
These come first. They are fixed text and fixed rules, never written by the AI.

1. **Accuracy notice.** Always visible above the AI content, before anything is generated. It can't be closed or collapsed:
   > **AI can make mistakes.** This list was put together by AI. It may be wrong or leave something out. Check it before you send it. It is not medical advice, and it does not replace your doctor.
2. **Emergency notice.** Always visible, beside the accuracy notice:
   > **In an emergency, call or text 911.** Don't wait for a reply here. Nobody is watching this page for emergencies.
3. **Specific results go to the practice.** The AI may list a result's name, number and date. It never says what the result means for the patient, whether it is good or bad, or what to do about it. Any question about a result gets this, with buttons to message or call:
   > **For questions about a specific result, contact your practice.** AI can't tell you what your result means for you. Message Dr. Okafor or call Oakridge Family Medicine at (555) 010-4400.
4. **Urgent words stop the AI.** What the patient types is checked before the AI sees it. Words such as chest pain, trouble breathing, stroke signs, fainting, severe bleeding or a severe allergic reaction show the 911 message, with a call button. The AI doesn't answer, and the text isn't added to the list by itself. Thoughts of suicide or self-harm show 988 as well as 911.
5. **A miss is possible.** The word check can't catch everything, so the emergency notice always stays on screen, whatever the check finds.
6. **Medicine questions** go to the practice too. The AI never suggests starting, stopping or changing a medicine.
7. **The sent list is labeled** "Prepared with AI, checked by [name]", so the practice knows.

On another person's record the wording uses their name. Notices are in English and Spanish, in the easy-read style, and are read in order by screen readers. The 911 message is announced as soon as it appears.

## How it works
1. An upcoming visit on Appointments has a "Get ready for your visit" button. It opens a page for that visit.
2. The two notices show first, with a "Simulated AI" label. The patient presses Start.
3. The assistant shows each step as it reads results, messages, reminders and medicines. Reduced motion skips the animation.
4. The draft list appears. Each line links to the record entry it came from.
5. "What's on your mind?" takes an example or typed words. Examples get one follow-up question, then become a point for the doctor. Anything else is added in the patient's own words, with a note that a live AI would ask a follow-up.
6. The patient edits or removes lines, then sends the list as a secure message. Nothing sends on its own.
7. "See a mistake get caught": the simulated AI adds a medicine the patient doesn't take. The check removes it and says why.

## Real and simulated
- **Real:** reading the record, the source check, the urgent word check, the results rule, editing, sending and the activity log.
- **Simulated:** the AI's wording, its follow-up questions and the wait.

The source check drops any AI line that doesn't point to an entry in the open record. It can't prove that a line with a source is worded correctly, which is why the accuracy notice stays.

## Scope
- Jordan's January 8 visit, and Evelyn's January 12 visit with Marcus preparing it.
- Not offered on limited records, because the list could show a teen's private results or messages.
- The activity log records that a list was started, sent or stopped by an urgent word. It never records what was typed.
- "How it was built" and the threat model explain what a live version needs: a server to protect the key, a privacy agreement with the AI provider, clinical review of the urgent words, and testing.

## Tests
- Both notices are present in every state, in both languages, for both accounts, and have no close button.
- Each urgent phrase stops the AI and shows 911. Ordinary concerns, such as morning dizziness, don't.
- Result questions show the practice's contact details and no interpretation.
- An unsourced line is removed. Nothing sends without a press. Typed text never reaches the log.
- The accessibility checks run on every state.
