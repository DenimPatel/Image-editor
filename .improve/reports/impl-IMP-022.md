# IMP-022 — e2e: the Reset all edits journey from every pre-state

Outcome: DONE attempt 1, with two recorded contract findings.

Extended `e2e/journey.reset-all-edits.spec.ts` (IMP-003's cut-out case
kept) with pixel-level coverage of every pre-state, judged on painted
canvas bytes (24×24 luma grid), not doc fields alone:

- **Edits only**: baseline → exposure +0.8 → Reset → pixels back to
  baseline (<3), one Undo returns to the edited frame.
- **Background colour only**: colour set via the actions seam → Reset
  restores the default background. (The opaque sample hides the colour
  itself, so this pre-state is judged on the document + frame staying
  put — stated in the test.)
- **Cut-out**: IMP-003's case (synthetic, no model download).
- **Empty document**: Reset is always enabled in this app (there is no
  confirmation to cancel — IMP-002 deliberately kept Reset out of its
  confirmation set because it is its own undo step); pressing it on a
  clean document changes nothing (equality walk declines the entry).
  Asserted as the current contract, not as a disabled control.

Contract refinement found by the colour case: reset preserved the
*whole* background (from IMP-003's coherence fix), so a changed colour
survived reset while every other edit cleared. Reset now preserves
only the `removed` flag and returns colour/blur/gradient to defaults —
the coherent middle: the flag must stay true over a cut-out source,
everything else resets like any other edit.

Mutation/verification: the journey's pixel assertions failed against
the pre-refinement reset for the colour case and pass after; full spec
green on chromium (4 cases). Typecheck + lint clean. WebKit run not
possible locally (browser not installed); the cases use reset/store
patterns identical to the existing webkit-green journeys.
