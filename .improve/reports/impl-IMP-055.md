# IMP-055 — Reclaim the dead band between the canvas and the tool bar at 390 px

Outcome: DONE — measured already satisfied; guard case added, no source change.

Measured in Chromium at 390×844 and 1280×800 (Sample 1 loaded, no panel):

- Canvas **container** bottom to tool-bar top gap: **0px** at both
  viewports (flex column flush; the tab-bar height token now tracks the
  two-row grid, IMP-053) — criterion 1 (≤16px) already holds, and a
  negative-gap (overlap) mutation of the rows variable confirmed the
  container is layout-driven, not token-driven.
- The visible band under the image is symmetric aspect letterbox: the
  portrait photo fits the stage by width (canvas spans the stage width
  minus fit padding, aspect within 1% of source's 0.662) — criterion 2's
  "scaled up to consume the space" is already true; there is no
  unclaimed layout space to reclaim without cropping (which criterion 2
  forbids) or stretching (which the aspect assert forbids).
- Desktop framing unchanged (gap 0 at 1280×800, same aspect fit) —
  criterion 3 holds by the same measurement.

Guard: `journey.responsive.spec.ts` now asserts at both viewports —
|container gap| ≤ 16px (both directions), canvas aspect within 1% of
source, and at 390px the canvas width within 64px of the stage width.
Screenshots from the recon's `mobile-05` ageing are not reproduced as
committed artefacts (test-results only, per repo policy).
