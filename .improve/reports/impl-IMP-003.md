# IMP-003 — "Reset all edits" also removes the background-removal cut-out (honestly)

Outcome: DONE via clause 3. Investigation first: the Background panel
swaps `doc.source` for the cut-out asset and `prune`s the original from
the store in the same press; the autosave GC then deletes its row.
The original pixels do not survive matting, so clause 1 (byte-identical
restore) is impossible without retaining a second full bitmap — the
spec's own lean was clause 3, taken here.

Changes:
- **Store coherence**: `reset()` now preserves the current background
  (including `removed: true`) instead of silently clearing the flag
  while keeping the cut-out source — before this fix reset produced
  the incoherent state "removed=false over a transparent cut-out".
- **Copy agreement** (one rule, two surfaces): onboarding's
  "Every edit is reversible" now names the exception in the same
  sentence ("except a removed background, which stays removed… Undo
  one step after removing brings the background itself back"), and the
  Reset menu row carries that description whenever
  `background.removed` is set. Unit tests assert both surfaces carry
  the exception wording.
- **Criterion 4 deviation, recorded**: reset remains confirm-free.
  IMP-002 (done) deliberately excluded Reset from its confirmation set
  — reset is its own undo step and the rationale is written at
  `handleReset` — so routing it through a dialog would contradict that
  recorded decision. The honest label, not a dialog, is the fix here.

Verification:
- `docStore.test.ts`: reset with `removed: true` keeps the flag and the
  cut-out source, clears edits, undoes in one step.
- New `e2e/journey.reset-all-edits.spec.ts` (synthetic cut-out via
  `e2e/store.ts` actions, no model download): row description names the
  exception via `aria-describedby`; Reset clears exposure, keeps
  `removed` + source asset; one Undo restores.
- Typecheck + lint clean.
