# Patient names link to that person's Home page

**Why:** the portal mentions people ("Evelyn's record has new results") but leaves the reader to find them in the record menu.

**Approaches**
- Name opens the person's Home page. Picked: shows what needs doing, with photo and date of birth, and matches the "Open Evelyn's record" button.
- Name opens their Health summary. Closer to a profile, but says nothing about what needs doing.

**What links:** patient names in the Home hero (greeting, headline, bullets), the "Everyone in your care" cards, the "You're viewing" banner, the billing notes, and the "Records you can open" list.

**What stays plain text:** a name when you're already on that person's Home page, or when the account can't open their record; doctors' names; message text; names inside buttons or menus.

**Rules**
- The "Switch to ... from the record menu" bullets go, since the names do that job.
- Two people are called Sofia Moreno. Each link carries the record, not the name, and its spoken name has the full name and date of birth.
- Access is checked as for any `?for=` link: Lucas's private sections stay private and each switch is logged once.
- Works in English and Spanish.

**Not included:** profile pages for doctors.

## Update: every remaining name

- Every patient name in page text links, including repeats, the greeting and "Signed in as". `src/names-sweep.test.tsx` checks every page of every record in both languages.
- Still plain text: names inside buttons, menus and tiles (a link can't sit inside another control), message text, pop-up notices, and doctors' names.
- On a one-person account the spoken name leaves out the date of birth, which that account's pages keep hidden.
