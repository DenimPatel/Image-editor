# IMP-016 — Document double-click-to-fit and add a discoverable hint

Outcome: DONE attempt 1.

- The gesture (already implemented in `EditorCanvas`) is now stated in
  the same words everywhere: the chip, the sr-only description, README
  and the `docs/FEATURES.md` D8-F14 row all say "Double-click the canvas
  to fit the whole photo."
- Criterion 2: the stage description (`#canvas-pointer-hint`, IMP-065)
  now ends with that sentence, so it is announced with the stage's name;
  the visible chip uses the same words.
- Criterion 3: after a deliberate zoom (viewport ≠ fit), a visible chip —
  `pointer-events: none`, so it never eats the double-click it advertises
  — names the gesture. `fitUsed` (session state in `EditorCanvas`)
  suppresses it after the first use. No tour, no new control.
- Criterion 4: `e2e/journey.double-click-fit.spec.ts`
  ('zooming in shows the hint, double-clicking fits again, and the hint
  stays suppressed') zooms with Ctrl+wheel, asserts the chip and the
  canvas transform's scale, double-clicks back to `scale(1)`, asserts
  `readDoc()` is deep-equal throughout (zoom is view chrome in uiStore,
  not document state — noted in the spec), zooms again and asserts the
  chip does not return. The D8-F14 row quotes the case title verbatim;
  grep-verified identical in both files.

Verification:
- Chromium e2e 1 passed (screenshot `double-click-fit-hint` attached).
- Mutation: `onDoubleClick` emptied → spec fails; restored, green.
- Unit (`Editor.test.tsx`): description contains the sentence; chip
  absent at fit, present after `setViewport({scale: 2})`.
- `npm run lint`, `npm run typecheck` clean; prettier on touched files.
