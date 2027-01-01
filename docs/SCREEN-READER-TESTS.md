# Screen reader test script

These are the manual checks to run with real screen readers. They haven't been run yet: the automated tests check names, roles and states in code (`src/features.test.tsx`, the axe suites), but only a person using NVDA, JAWS, VoiceOver or TalkBack can confirm what is actually announced. Record the date, browser, screen reader and version, and the result of each step.

## Set-up

| Screen reader | Browser | Start | Read next / previous | Jump by heading | Landmarks | Form fields |
|---|---|---|---|---|---|---|
| NVDA (Windows) | Firefox or Chrome | Ctrl+Alt+N | Down / Up arrow | H / Shift+H | D | F, or Tab |
| VoiceOver (macOS) | Safari | Cmd+F5 | VO+Right / VO+Left (VO = Ctrl+Option) | VO+Cmd+H | Rotor, VO+U | VO+Cmd+J, or Tab |
| VoiceOver (iOS) | Safari | Settings, Accessibility | Swipe right / left | Rotor to Headings, swipe down | Rotor to Landmarks | Rotor to Form controls |

Open https://dwillcode.github.io/patient-portal-demo/ for each run, once in English and once with `?lang=es` added to the address.

## Steps

1. **Sign-in page.** Expect the page title "Sign in · Patient portal demo", one heading level 1, and the language picker announced as "Language, combo box, English". Choose Español: the page should switch to Spanish and the screen reader should read it with a Spanish voice (the page's `lang` changes to `es`).
2. **Picking a person.** Under "Who do you want to be?" there should be a list of six people, each with a heading. Each button should name its person, such as "Continue as Jordan Rivera". The three steps under "How it works" should read as a list of three.
3. **Code step.** Press a Continue button. "Pick someone else" should return focus to that person's button. Focus should land in the "One-time code" field. Type a wrong code and submit: the error "That code didn't match. 4 tries left." should be announced without moving focus.
4. **Skip link.** After sign-in, press Tab once. Expect "Skip to content, link". Activating it should move to the page heading.
5. **Navigation.** Find the navigation landmark "Portal sections". The current page should be announced as current ("current page").
6. **Collapse the sidebar.** Find the button "Collapse sidebar, expanded". Press it: it should now read "Expand sidebar, collapsed", and each link in the navigation should still be read with its full name.
7. **Record switcher (Alicia).** The button should read "Record open: Alicia Moreno, Born Feb 17, 1986. Change record, collapsed". Press it: focus moves to the open record in the list; Up and Down arrows move between people; each is read with name, date of birth and relationship. Escape closes the list and returns focus to the button. Choosing a person should announce "Now viewing Sofia Moreno's record." and move focus to the new page heading.
8. **Whose record.** Find the region "Whose record is open". It should name the person, date of birth and the kind of access.
9. **Family view (Alicia's Home).** Find the radio group with "Just me" and "Everyone in my care". With "Everyone in my care", each person's card should be a list item with a heading level 3 (their name). Lucas's card should read "Private" for messages, results and medications.
10. **Test results (Jordan).** Each report is a heading level 2 containing an expand button with its expanded state. Inside, each result is a heading level 3. Check that "Read aloud the note for Hemoglobin A1c, toggle button, not pressed" is announced, and that pressing it changes the state to pressed. Turn on "Easy-read notes" (a switch) and check that the shorter note is read.
11. **Booking with accommodations.** Book a visit: the time slots are a radio group named "Available times", the visit kind a radio group, and "Accommodations (optional)" a group of checkboxes. Submit without a time: "Pick a time to continue." should be announced. After booking, the visit should read the accommodations requested.
12. **Compose with errors.** Send an empty message: the error list should be announced, and each field in error should read as "invalid entry".
13. **Masked identifiers.** On Health summary, "Show date of birth, button" should reveal the value, and the value should be read; it hides again after 10 seconds.
14. **Settings.** Each switch should read its name, "switch" and on or off, then its hint. The text size choices are a radio group named "Text size".
15. **Timeout warning.** Set the timeout to 1 minute in Settings and wait. The dialog "Are you still there?" should be announced as an alert dialog, focus should be on "Stay signed in", and Tab should stay inside the dialog.
16. **Images.** On Health summary, the photo should be read as "Photo of …, taken at the new-patient visit on …". Elsewhere photos next to names should not be read at all.
17. **Definitions (Jordan).** On Home, find "A1c, button, collapsed" in the main heading. Press it: "A1c: Average blood sugar over the past 2 to 3 months." should be announced without moving focus. Escape closes it. The Glossary page should read as four lists of terms, each term followed by its meaning.
18. **Care Team (Jordan).** Each provider should be a heading level 2. "Send a message to Dr. Lena Park, link" should open a new message with Dr. Park already chosen.
19. **Maps (Jordan, Appointments).** The in-person visit's map should read as one image that names the clinic and its streets. Each map link should read like "Apple Maps: directions to Oakridge Family Medicine, suite 210 (opens in a new tab)". The video visit should have no map.
20. **Get ready for a visit (Jordan, Appointments).** On the page, the accuracy and emergency notices should be read before the "Make my list" button. While the list is made, each step should be announced once, then focus should land on "Your list for the visit". Each Edit and Remove button should name its line.
21. **Urgent words.** In "What's on your mind", type "chest pain" and press Add. The 911 message should be announced at once, without moving focus. "Change what I wrote" should return focus to the box with the text still there.
22. **Admin app (`/admin/`, Dana).** On Practice details, clear the main phone. Moving back to the field should read its error. The bar at the bottom should announce the number of changes and problems, without repeating on every key.
23. **Publishing (Robin).** On Review and publish, each change should read as its name, then before and after. After Publish, "Published" should be announced.
24. **Check in (Jordan, Home, "Check in online").** Each step should announce "Step 2 of 5" and its name when it opens. Each medicine should read as a group with its name and three choices. Leave a question empty and press Next: the list of missing answers should be read. On step 3, type "chest pain" and press Next: the 911 notice should be read at once.
25. **Change a time (Jordan, Appointments).** "Reschedule" should say which visit it's for and whether it's open. After moving the visit, focus should land on that visit's name. Ask for an earlier time and play the offer: the new time should be read out.
26. **Read a visit summary (Jordan, Appointments, "See the visit summary").** The title should be read first. In "Next steps", each link should be read with its step. Open a definition in the doctor's note. Then switch to Spanish: the note should be read with an English voice and its definitions with a Spanish one.
27. **Share the record (Jordan, Health summary, "Share with a doctor").** Press "Make a share code" with nothing filled in: the missing name should be read out, with focus on its field. Make a code: "For" and the name should be read, then the code one character at a time. Stop sharing: focus should stay on that share.
28. **Pay a bill (Jordan, Billing, "Pay online").** Choose "A little each month" and change the months: the new payments should be read out. Press "Review payment": "Check before you pay" should be read. Pay: the receipt's title should be read.
29. **Estimate a cost (Jordan, Billing).** Choose a visit: your part, the full price and the reason should be read once, without moving focus.
30. **Choose what Marcus sees (Evelyn, Your choices).** Each switch should read its name, on or off, and its hint. Turn off "Test results": "Marcus Bell can no longer see Test results" should be read once. Press "Stop all sharing": the question and "Keep sharing" should be read.
31. **Wait for a review (Evelyn, Your choices, then Test results).** Choose "After a doctor has reviewed them", open Test results and press "Show it now": the opened report should be read.
32. **Message topic (any account, New message).** The 911 notice should come before the first field. Choose a topic: who was chosen should be read, without moving focus.
33. **Search the menu (any account).** Each group in the menu should read as a named list. In "Search the menu", type "refill": the number of matches should be read. Press Enter: the first match should be read. Press Escape in the box: it should clear.
34. **Video visit (Jordan, Appointments, "Try the video visit").** Each step's heading should be read. In the call, press "Next line": only the new line should be read. Turn captions off and on.
35. **Home readings (Jordan, Health summary, Home readings).** Take a reading: "Saved" and the number should be read. Send a dangerous reading: the 911 notice should interrupt.
36. **Another hospital (Jordan, Health summary).** Press Connect without checking the box: the error should be read. Connect: each entry should be read with its source.
37. **Home lists (Alicia).** Move by heading from person to person, then through Sofia's list: each line should read its action, her name and the facts. The message buttons for the two Sofias should be told apart by date of birth.
38. **Theme (sign-in page or top bar).** The picker should read as "Theme" with Auto, Light and Dark.

39. **Portal helper (Jordan, Help menu).** The accuracy and 911 notices should come before the question box. Choose "When is my next visit?": focus should land on the answer's heading, starting "You asked". Press "Ask another question": focus should return to the box. Type "chest pain" and press Enter: the 911 notice should interrupt, with focus still in the box.

40. **Book from the follow-up list (Jordan, Test results).** Each button should name its test, such as "Book a follow-up for Triglycerides", and say whether its form is open. Opening it should read the form's title. After booking, focus should land on that test's line, which should say it's booked.

41. **Communication needs (Jordan, Your choices).** Each question should read as a group with its hint. Check "Sign language interpreter": "Communication needs saved" should be read, and the new list of sign languages should be next. Choose "Text or secure message only": at the end of any page, texting should now come before calling.
42. **Interpreter for a visit (Jordan, Appointments, after 41).** The visit should read "Sign language interpreter: requested". Press "Play the clinic confirming": the confirmation should be read, with focus on it.

43. **A1c as a table (Jordan, Home).** Follow "See the chart as a table". Focus should land on the table and read its caption. Move through it: each cell should read with its month and column.
44. **Visit summary, easy and aloud (Jordan, Appointments, a past visit).** Turn on "Easy-read notes": the short version should be next. "Read aloud: Visit summary" should become "Stop reading". Check that the browser's voice and the screen reader don't talk over each other in a confusing way.
45. **Plain text copy (Jordan, Print or download the record).** Download plain text and open it with a braille display or screen reader. Each part should have a blank line before it, and nothing should be read as decoration.
46. **Windows contrast theme.** Turn one on in Windows and visit every page. The current menu item, chosen options, switches, chart and result ranges should all be visible.

47. **Guided tour (sign-in page, then Jordan).** Press "Take the guided tour": the text saying the guide is on should be read. After signing in, focus should be on "One thing first" with no sound. Press Next: the new page should open with focus on the next title. Read the words, then press Listen and check whether the two voices can be told apart, and that Pause voice is easy to reach. Escape should return to the numbered button.

48. **Long pages (Terms and definitions, then Security).** "On this page" should be announced as a navigation landmark with a list of sections. Choosing one should read that heading. Further down, "Back to top" should land on the page title. On a phone, open the menu and use the escape gesture: it should close and return to the Menu button.

49. **Choosing a tour (sign-in page).** With the guide on, the three tours should be read as radio buttons, each with its description. Choosing Security and privacy should announce that Evelyn Bell's account comes next. At the last stop, the panel should say that Alicia Moreno's account is needed, and after signing in with it the tour should carry on at "Two children, one name".

50. **Interpreter on screen (Jordan, after 42, Appointments, video visit).** Join the call. The text "On screen" should name the doctor and the interpreter, and say who is largest. Change "Who is largest on screen": the new answer should be read once. Repeat with an interpreter that isn't confirmed: the note should say nobody has joined.
51. **Report an accessibility problem (any page, at the end).** The button should say if it's expanded. Press Send report with nothing written: focus should return to the box and the error should be read. Write something and send it: focus should land on "Thank you", and the text should name the right page.
52. **ASL videos (Help menu).** Each topic should be a heading, followed by "Video not made yet" and its words.
53. **Add a pharmacy (Your choices, Preferred pharmacy).** "Add a pharmacy" should move focus to the name field and read the form's name. Save it empty: focus should stay on the name and the error should be read. Save a good one: focus should land on it in the list, announced as selected. Its Edit and Remove buttons should say which pharmacy they're for.
54. **Confirm details at check-in.** The phone, address, email, plan and member ID should be read before each "Is it right?" question, and again on the last step. "No" should come before "Yes" in the questions step.
55. **Numbered to-dos (Marcus, Home).** Evelyn's list should read as seven items with their numbers. Marcus's own next visit should read as a separate line without a number.
56. **Add to calendar (Appointments, Home, after check-in).** The button should name the visit and say if it's expanded. The Google Calendar link should say that it opens in a new tab.
57. **Forms that open.** Press Book a visit, Reschedule, New message and Report an accessibility problem. Focus should land on the first field, and the form's name should be read with it. New message should also read the 911 note. Cancel a booking: focus should return to Book a visit.
58. **Error lists.** In check-in, a new message, and booking without a time, press the send button early. The list should be read. Press an entry: its question should be read with its error.
59. **Teen's choices (Lucas, Your choices).** Three switches should be read in a group named "Share with Alicia Moreno", and three more in "Share with Daniel Moreno", all off. Turning one on should announce that Alicia can see that part, without moving focus.
60. **Two parents (Alicia, then Daniel).** As Alicia, open Sofia's messages and move to the reply box: "Daniel Moreno can also read messages in Sofia's record" should be read with it. Book a visit for Sofia, sign out without reloading, and sign in as Daniel. The visit should read "Booked by Alicia Moreno". In Sofia's Billing, each bill should say which parent it goes to. On Health summary, "Who can open this record" should read as a list of two.

61. **Audit demo, the notice (`/audit/before/`, then `/audit/after/`).** Before: start reading, and after two seconds the notice should interrupt and take focus. After: it should be read once, in its place, and never move focus. Close it: focus should go to the clinic's name, and it should stay closed on the next page.
62. **Audit demo, photos and links (Providers page, both versions).** Before: file names should be read for four photos, and the list of links should repeat "Read bio". After: photos should be skipped, each name should be a heading, and each link should name its provider.
63. **Audit demo, the menu (both versions).** Before: the button should be read as a link with no state, and Tab should leave the open menu. After: "Menu, button, collapsed" should open a dialog named "Menu", and Escape should return to the button.
64. **Audit demo, filter and form (after version).** Choosing a town should announce how many clinics are showing. Send the empty form: the list of errors should be read, and each one should lead to its field, read with its error.

65. **Work page (`/work/`), the first example.** "Before" and "After" should be read as two radio buttons in a group named "Which version?". Choose After, then read on: the picture, the heading and the list should be the new ones.
66. **Work page, a clip.** The player should say which clip it is, and nothing should play until Play is pressed. Captions should be on. "Read the steps" should say if it's expanded.
67. **Try it yourself (Work page, "Families share one password").** The portal should open on the code page with focus in the code box. The steps are a region named "Try it: Two parents, one child", read as a numbered list. "Make small" should say if it's expanded. After signing in, "Close steps" should move focus to the page's title.
68. **Tour stickers (top of any page).** The button should say if it's pressed. Turning it on should announce how many stickers the page has, and focus should stay on the button. Tab to a sticker: its number, its name and one sentence about it should be read. Choose it: the popup's title should be read, then what the part is and "Try it here". The clip itself shouldn't be read, only its "Pause clip" button. Escape should return to the sticker.
69. **Settings row above the logo (any page, phone and computer).** The first stop after the skip link should be the language picker, then the theme picker, then "Tour stickers". Browsing by landmark, the row should read as "Language, theme and tour". On a phone the clinic's name should still be followed by "Patient portal", which is no longer visible there.
70. **Check-in form (Jordan, Appointments, "Check in online").** Press Next with nothing chosen, and again after choosing "Something changed": each missed question should be read as invalid with its message. Browsing by heading, "Contact information", "Insurance" and "Communication needs" should each come before their own details. The colored progress bar should not be read, only "Step 1 of 5".

## Known limits to confirm

- Some screen readers read the "·" separator aloud; note where it gets in the way.
- Tab titles change to show unread messages ("(1) …"); check whether this is announced and whether it helps or distracts.
