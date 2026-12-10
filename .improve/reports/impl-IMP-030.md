# IMP-030 — A failed export says what failed and keeps the document

Outcome: DONE attempt 1.

Existing machinery already persisted error toasts and never wrote the
document on encode; the gap was the *remedy* — a generic engine string
with a generic hint. `describeDownloadFailure` now branches by cause:
out-of-memory/allocation → "ran out of memory at this size" + smaller
size remedy; encoder/TypeError → names the format + different-format
remedy; anything else keeps the engine's own words beside the standing
retry hint. The persisted `'error'` toast and the in-sheet alert both
carry message + remedy; the error log survives reload (asserted).

Verification:
- Unit (`ExportSheet.test.tsx`, +2): forced `RangeError` and `TypeError`
  encodes → alert names cause + remedy, error toast present, **zero**
  anchor downloads recorded, and `present` JSON-identical before/after.
  Mutation (memory branch disabled): the memory case fails.
- E2e (`journey.failed-export.spec.ts`): `createObjectURL` armed to
  throw → alert visible, zero download events, `readDoc()` deep-equals
  pre-export, persisted entry still found after reload.
- Criterion 3 reading: there is no pre-encoded blob to disable — every
  action encodes atomically before `downloadBlob` is reached, and the
  button is disabled while running; a failed encode offers no file at
  all (asserted), which is the behaviour the clause exists to pin.
- Typecheck + lint clean (incl. the `output.format` dep the new branch
  reads).
