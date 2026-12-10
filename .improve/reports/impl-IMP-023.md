# IMP-023 — e2e: the preset apply and delete journey

Outcome: DONE attempt 1.

`e2e/journey.preset-apply-delete.spec.ts` (fixtures `test`, looks located
by accessible name from `LUT_PRESETS`, never by thumbnail `src`):

- **Looks compose**: exposure moved first, then Portra, then Noir —
  `readDoc()` shows each look id in turn with the exposure intact
  (composition over adjustments, not replacement); two Undos step back
  one look at a time, exposure untouched throughout.
- **Bundled looks say so**: preset buttons now carry
  `aria-describedby` to a "Bundled look — cannot be deleted." note
  (criterion 4 — previously the absence was silent by omission).
- **User preset lifecycle**: save "Warm evening" at exposure +0.3,
  move away, re-apply from the popover (exposure restored), delete via
  the confirmation dialog, reload — resumed session confirms via the
  resume card — and the preset is absent from the list. The delete
  toast and the confirmation are the existing IMP-008/D2 durable-report
  surfaces; deletion itself is stored-list removal (localStorage), so
  reload absence is the durable evidence.
- Cloning a user preset is not supported by the popover today; per the
  item's notes that is logged here as a follow-up, not built.

Verification: chromium 2 passed; mutation (bundled description unwired)
fails the compose case; typecheck + lint clean. WebKit/mobile legs run
the same file in CI (chromium-only locally).
