# Admin app for portal settings: design

**Status:** waiting for approval. Nothing is built.

## Why
The people who run the practice need to change how the portal looks and works without asking a developer. Today those settings are fixed in the code.

## Approaches
| Approach | Good | Not so good |
|---|---|---|
| **Separate app, same project (picked)** | Patients never download admin screens. Both apps share one settings format. One build and one deploy | Two pages to build and test |
| Admin pages inside the portal | Least work | Mixes staff and patient sign-in. Every patient downloads the admin code |
| Separate app in its own project | Strongest separation | The settings format can drift apart. Two deploys to keep in step |

## What administrators can change in the first version
**Practice details**
- Practice name, main phone number, text number
- Opening hours for each day (new: patients would see them with the contact details)
- Color set: four ready-made sets, each tested for readable contrast in light, dark and high-contrast modes. This replaces blocking bad colors: there are none to pick

**Features** (on or off)
- Billing, online booking, visit preparation, Spanish

**Notices**
- One banner, such as a holiday closure, with a start and end date. Plain text, up to 200 characters. Spanish text is required while Spanish is on

## What they can't change
These have no setting at all, and the admin app lists them with the reason:
- The 911 notices, the AI accuracy notice and the urgent word check
- The two-step sign-in and automatic sign-out
- The activity log
- Secure messages and the main phone number: patients always need a way to reach the practice
- Teen privacy rules, until the later version that adds policies

## The screens
```
/admin/   Oakridge Family Medicine - Portal settings      Signed in as Dana Whitfield (Editor)
+--------------------+--------------------------------------------------+
| Practice details   |  Practice name   [ Oakridge Family Medicine   ]  |
| Features           |  Main phone      [ (555) 010-4400             ]  |
| Notices            |  Opening hours   Mon [08:00] to [17:00]  ...     |
| Review and publish |  Color set       (o) Teal ( ) Blue ( ) Plum ...  |
| History            |                                                  |
| Always on          |  2 changes not published   [Preview] [Review]    |
+--------------------+--------------------------------------------------+
```
- **Sign in:** pick one of two made-up staff accounts, then the same demo code step the portal uses. Dana Whitfield is an editor, Robin Castellano is an approver. The page says it's a demo.
- **Review and publish:** every change as before and after, in plain words, with a required reason.
- **History:** each published version with who, when and why. "Restore this version" makes a new draft from it, so nothing is erased.

## How a change goes live
1. An editor changes settings. They save to one shared draft, which patients don't see.
2. **Preview** opens the portal with the draft and a "Preview" bar across the top. It uses the demo patients.
3. The editor sends the draft for approval. Editing it again takes it back out of approval.
4. An approver publishes it or sends it back with a note. Editors have no Publish button.
5. Open portal tabs in the same browser pick up the change.

**When a patient is using the portal at that moment:** the name, phone numbers, colors and notice update right away. A feature that was turned off leaves the menu, but a page someone has open stays until they leave it, so nobody loses what they were typing.

**When a feature is off:** its page, menu entry and every link or button to it go away. With billing off, the balance leaves Home too. An old link to it opens Home with a short message. With booking off, the page says to call the practice.

## How it's built
- `src/config/`: the settings type, defaults that match today's portal, a validator, and saving and loading. Both apps use it.
- `src/admin/` and `admin/index.html`: the admin app, as a second page in the same Vite build. It deploys with the portal.
- The portal gets settings from its store instead of fixed values. The practice name and phones are read directly in five files today, and the billing page has the practice name written into its text in both languages. All of these move over.
- The portal reads only the published settings (and the draft in preview). It has no code that writes them.
- Settings are saved in the browser as `ppd.config.published`, with the draft and history under separate names. They hold no patient information.
- Anything read back is checked first. If published settings are damaged or from an unknown version, the portal uses the defaults and still opens.
- Text is shown as plain text, never as HTML. Phone numbers must have 10 digits.
- "Reset the demo" returns everything to the defaults, after a confirmation.

## Limits of the demo
- Changes only appear in the browser they were made in.
- The roles are a demonstration, not protection. Anyone can open `/admin/`, and someone with browser tools could edit the saved settings. The page and the threat model will say so.
- **A real version needs** a server that stores settings, checks the role on every change and keeps a history nobody can edit, plus the practice's own staff sign-in.
- Changing the practice name doesn't change the sample visits' addresses, such as "Oakridge Family Medicine, suite 210".

## Not in the first version
Logo upload, care team editing, message routing, teen and caregiver policies, sign-out limits, several practices in one admin app, and Spanish for the admin app itself.

## Tests
- With no saved settings, the portal looks and works exactly as it does today (all current tests still pass).
- Each setting reaches every place it appears, in both languages. Each feature that's off leaves no link behind in any account.
- With every feature off, the 911 and AI notices, messages and the phone number remain where they belong.
- Damaged, old or hostile saved settings fall back safely, and a notice containing HTML shows as text.
- An editor can't publish. Drafts never show outside preview. Restoring keeps the full history.
- Every color set passes the contrast tests in all modes.
- The built patient files contain no admin code, and the admin files contain no patient records.
- Accessibility checks on every admin screen, at 320 px and 200% text, by keyboard and in dark mode.

## Build order
1. Move today's settings into `src/config/`, with no visible change
2. Portal reads published settings: details, features, notices
3. Admin app: sign-in, editing, preview
4. Approval, history and restore
5. Docs, threat model and full checks

## Open question
Can an approver publish changes they made themselves? **Suggested: yes, and History marks it "published without a second person".** A small practice may have only one administrator, and a wrong phone number needs a fast fix. Requiring two people is safer but can hold up urgent changes.
