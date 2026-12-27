# How AI was used to build this

The goal is to show that AI-driven development can move fast on regulated software without giving up rigor. The engineer sets the spec and owns every decision; AI does most of the typing.

1. **Spec first.** User stories for each screen, written from patient-portal experience: what patients need, what they should never see, and what every action must log.
2. **Threat model.** An AI pass listed threats per screen. The engineer keeps the real ones and turns each into a control (see `THREAT-MODEL.md`).
3. **Security helpers before screens.** The audit chain, vault, second factor, idle timer and input checks were written first, so every screen builds on the same pieces. The audit chain, second factor, masking and input checks have unit tests.
4. **Screens in small pieces.** Typed React components generated against the spec, one screen at a time.
5. **Prove each control.** Unit tests for the audit chain, second factor, masking and input checks; a smoke test that signs in and opens every screen; type checking in strict mode.
6. **Accessibility pass.** Keyboard walk-through, labelled fields, live regions for alerts and toasts, visible focus, phone-width layouts.
7. **Engineer owns the decisions.** What to build, which risks matter and what ships are the engineer's calls.

Tools: Claude Code for generation, Vitest, TypeScript strict mode.
