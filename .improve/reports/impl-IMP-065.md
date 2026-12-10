# IMP-065 — Announce that the drawing canvas requires a pointer

Outcome: DONE attempt 1 (limitation-stated branch, per criterion 2's
either/or — recorded here as required: full keyboard drawing is a
feature, not a polish item, and is out of scope for this item).

- The canvas stage (the stable wrapper both backends paint into) now
  carries `role="img"`, `aria-label="Photo canvas"` and
  `aria-describedby="canvas-pointer-hint"`; the hint (`Placing a stroke
  requires a pointer or touch.`) is visually-hidden text inside the
  stage. The label deliberately does not sit on the generated
  `<canvas>` element, which both backends swap on context loss.
- The Draw panel's empty state says the same thing in visible text:
  "create one, then sketch on the canvas with a pointer or touch."
- Skip link honesty (criterion 3): the editor skip link targets
  `#editor-main` (the `<main>`, tabIndex -1), so its label changed from
  "Skip to the canvas" to "Skip to the editor" in the app and every
  test that quoted it. Hub's already said "Skip to content".
- Scoped to Draw per the notes; Text/Stickers/Redact/Frame drag-only
  placement is a separate item, as filed.

Verification:
- Unit (`Editor.test.tsx`): stage role/label/describedby + hint text;
  skip-link text.
- E2e (`journey.layer-panels.spec.ts`, chromium): stage located by
  role+name, description contains "pointer", Draw empty state visible
  with the same words. Skip-link cases in shell/a11y-keys/phone-extremes
  updated and green.
- Mutation (stage label removed): the Editor unit case fails.
- Typecheck + lint clean; `a11y.spec.ts` ALLOWED untouched (empty).
