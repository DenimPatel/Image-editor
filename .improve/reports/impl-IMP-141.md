# IMP-141 — Keep the crop readout on one line at large text scale

Outcome: DONE attempt 1.

Measured before: readout 83.2px tall at 390px/xlarge (wraps to two
lines), and — discovered while fixing it — with Perspective on, the hint
paragraph grows the readout until the flex stage collapses to ~0px and
the absolutely-positioned canvas + handles paint over it.

Changes:
- At `data-text='xlarge'`: readout forced to one nowrap line, buttons
  icon-only (labels clipped to sr-only, names preserved on
  `aria-label`; new `PerspectiveGlyph`, `UndoGlyph` for Reset), and the
  dimensions keep a fixed 13px reading size. Height at xlarge/390px:
  **43px** (≤56 criterion), dimensions + aspect still live
  ("1271 × 1920 px · 2:3").
- `.canvasStage` gains `min-height: var(--ie-canvas-floor, 148px)` — the
  floor the sheet-space arithmetic already promises — so a tall readout
  can never squeeze the stage to nothing and paint handles over it.
  The readout remains a flex sibling below the stage at every scale.
- Declaration pins in `responsiveLayout.test.ts`; the CropOverlay
  perspective-quad assertion now distinguishes glyph polygon from quad.

Verification:
- E2e (`journey.crop.spec.ts`, chromium): xlarge set via the real
  appearance storage + reload → readout ≤56px one line, dims present,
  Reset/Perspective operable by name, Perspective toggle works, and
  every handle is disjoint from the readout box after the refit settles.
  Full crop spec green (10).
- The overlap failure pre-fix is the mutation evidence (all eight
  handles intersected the readout rect with the hint visible).
- Typecheck + lint clean. Appearance stays chrome-only (data-attribute
  reaches the page; nothing enters Doc/history/IDB — invariant 7).
