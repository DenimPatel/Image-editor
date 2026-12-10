# IMP-142 — Replace the vacuous assertion in `frameFit.test.ts`

Outcome: DONE attempt 1.

The case "reserves the same padding on both axes" fitted a square frame
and asserted `width === height`. A square frame yields a square fit under
*any* padding — including none — so the case could not fail for the reason
it named. Replaced with cases that pin the reservation itself:

- `reserves the padding on both axes, so the tighter axis alone decides
  the fit` — square frame in a wide area and in a tall area; the fitted
  side is exactly `600 - 2 * FRAME_PADDING` either way.
- `never draws outside the padded area, whatever the aspect` — wide, tall
  and square frames all fit within `area - 2 * FRAME_PADDING` on both
  axes. This is the property the IMP-041 layout depends on: the readout
  row reserves its space by shrinking the area the stage reports (in
  `CropOverlay`'s layout, asserted structurally in `CropOverlay.test.tsx`),
  and overlay + canvas agree because both fit through this one function.
- `upscales a small frame until the padded area binds` — added coverage.

Mutation proof (each reverted exactly; `frameFit.ts` diff empty after):
- Drop height padding (`availableH = area.height`): 4 cases red.
- Drop width padding (`availableW = area.width`): 3 cases red.
- Restored: 7 passed (file grew 5 → 7 cases; count does not decrease).

Verification: `npx vitest run src/lib/crop/frameFit.test.ts` green;
`npm run typecheck` and `npm run lint` clean; prettier applied.
