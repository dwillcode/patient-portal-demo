# Patient name links: plan

**Spec:** `docs/superpowers/specs/2026-12-28-name-links-design.md`

One task, since every place shares one component.

- `src/components/PersonLink.tsx`: `PersonLink({ recordId, children })` renders a link to `#home?for=<record>`, or plain text on that person's Home or without access. `NameIn({ text, recordId })` links the first mention of a person in a sentence.
- `src/nav.ts`: `pinAddress(recordId)` adds `?for=` to the current address before leaving it, so Back returns to the same person.
- Use them in the hero bullets, family cards, banner, billing notes and "Records you can open".
- The hero greeting and headline only ever name the person whose Home it is, so by the plain-text rule they need no link.

**Tests:** `src/names.test.tsx`

**Review focus**
- Back after a name link returns to the same page and person.
- The two Sofias open different records.
- One access log entry per switch; Lucas's private sections stay private.
- Spanish sentences link the name too.
- No links on that person's own Home.
