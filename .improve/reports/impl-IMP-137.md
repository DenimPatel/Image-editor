# IMP-137 — Announce the three settings a passport Document chip rewrites

Outcome: DONE attempt 1.

- `applySpec` now diffs before/after around the existing single
  `applyPassportSpec` update and toasts one status message naming only
  what changed: `US Visa 2 × 2 in applied: crop updated; output 600 × 600
  px (1:1); background set to #ffffff.` Output pixels and aspect ratio
  are read from the document after the change (`effectiveOutputSize`,
  gcd-reduced aspect). A chip that changes nothing (same values) raises
  no toast — the store's equality walk already declines the history
  entry, and the changed-list is empty.
- One history entry per press (the update was already single-entry via
  actions since IMP-104); one Undo restores crop/output/background.

Verification:
- Unit (PassportPanel.test): full-change announce (pre-cropped fixture so
  all three genuinely move) + exactly one past entry; no-background spec
  ('Generic ID photo') names output only; re-choosing the same document
  announces nothing and pushes no history.
- E2e (`journey.passport-document.spec.ts`): UK chip → status names all
  three → `readDoc()` shows the spec applied → one Undo restores output
  and passport exactly.
- Mutation (announcement removed): both announce unit tests fail.
- Typecheck + lint clean. (Process note: IMP-104's rewiring had removed
  the `specBackgroundColor` import this item needs; caught by the new
  tests failing with the toast absent, import restored.)
