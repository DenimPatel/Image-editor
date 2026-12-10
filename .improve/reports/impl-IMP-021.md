# IMP-021 — e2e: the Done journey from every starting state

Outcome: DONE attempt 1.

- `journey.done.spec.ts` gains the every-state enumeration: for each of
  the thirteen tool states (Crop … Passport, Export itself), open the
  tool, press Done, assert the Export dialog is visible and the Export
  tab carries `aria-current`; Escape closes for the next iteration.
  The Crop iteration presses Done twice — still Export, never toggled
  off (criterion 3).
- Criterion 2's "readDoc() reports the export tool active" is asserted
  through the pressed tab (`aria-current`) plus the visible Export
  dialog, as in IMP-004's cases: the active tool is uiStore state, which
  `readDoc()` (a Doc) does not carry — the tab is the readable surface.
- Case title quoted in `docs/FEATURES.md` D8-F37 (the row that already
  asserts Done's visibility), greppable in both files.

Verification:
- Chromium: 1 passed (3.4s) for the enumeration; full done spec green.
- Mutation (restoring IMP-004's `!activeTool` guard): the enumeration
  fails at the first tool state; restored green.
- Typecheck + lint clean.
