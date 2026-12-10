# IMP-134 — Add a Split view to Compare

Outcome: DONE attempt 1.

- Split renders the edited document on the right and its unedited twin
  (`compareDoc`) on the left of a draggable divider, both at the same
  viewport scale, with the layer stack clipped to the edited side so
  overlays never paint over the original. No new render pass: a second
  backend (same contract, `createBackend` gained an additive canvas
  parameter) renders offscreen and the 2D compositor clips — criterion
  3's "existing contract" branch, no parity extension needed.
- The divider is a focusable `role="separator"` (name "Compare
  divider", `aria-valuenow` as percent, ArrowLeft/Right ±1%, Home/End
  extremes) and drags by pointer through the same `setSplitPct` path
  (clamped 0–100 in the uiStore setter). Split state is chrome only.
- Failure handling: a failed compare render disposes the second
  backend, records `render.backend`, and turns split itself off — the
  single view keeps working, never a silent one-sided frame.
- Drive-by: the three toggle buttons previously shared one absolute
  position (Blink painted over Compare); they now sit in a flex row.

Verification:
- E2e (`journey.crop-preview.spec.ts`): exposure edit, Split on —
  left half matches the pre-edit grid (<3), right matches the edited
  grid (<3), left≠edited (>3); ArrowRight/Home/End move
  `aria-valuenow` 50→51→100→0. Mutation (composite skipped) fails it.
- `journey.compare.spec.ts` fixed en route (its loose 'Compare' locator
  substring-matched Blink/Split labels — latent since IMP-119; now
  exact) and green with Blink.
- `shader-parity` re-run and recorded: **skipped** on SwiftShader
  (`ANGLE … SwiftShader driver`, skip-reason annotation with the
  observed renderer) — a skip, never read as a pass. No pass was added,
  so no parity extension was required.
- Unit: frameKey split fields (incl. percent inert while off), uiStore
  clamp. Typecheck + lint clean.
