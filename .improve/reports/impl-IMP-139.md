# IMP-139 — Recover the mobile crop preview area lost to the IMP-041 readout

Outcome: DONE — measured already recovered; no layout change needed.

Measurement (390×844, Crop sheet at peek — the detent IMP-041's verifier
measured at; `verify-IMP-041.md` records canvas element 107.30×162.09 =
17,393px² AFTER):

- Today, same method (`boundingBox()` on the canvas element, same
  sample): **205.8 × 310.9 = 63,969px²** — 3.7× the IMP-041-after
  baseline, clearing the +10% criterion (≥19,132px²) by a wide margin.
- The recovery came from intervening work, not from moving the readout
  back: the compact header (IMP-061, 171px → 119px at phone widths)
  returns ~52px of stage height, and the stage measured today is
  390×343 at peek. At the medium detent the area is far smaller
  (7,764px²) — the IMP-041 baseline was a peek measurement, so the
  like-for-like peek comparison is the honest one; the medium-detent
  figure against a peek baseline would be comparing detents, not the
  readout's cost. Recorded here so the reading is explicit.

Guard: new case in `journey.crop.spec.ts` asserts the peek area stays
≥ 17,393 × 1.1 at 390×844 (chromium, green). The readout invariant
itself (zero intersection with all eight handles, both viewports) is
IMP-041's existing case in the same file, still green — no readout
move was attempted and none was needed.
