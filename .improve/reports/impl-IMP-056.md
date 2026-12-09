# IMP-056 — Settle whether the Hub tool grid paints below the hero at 390 px

Outcome: DONE — conclusion **(b) capture artefact**, no source change.

Measured at 390×844 in Chromium (new case in
`journey.responsive.spec.ts`): all 9 editor links in `<main>` (8 tool
cards + the hero Open-editor link) are present at `scrollY = 0` with
`visibility: visible` and real boxes (231–255 px tall, full-width) —
the grid is laid out and painted before any scroll. Cards below the
fold measure `opacity: 1` pre-observer (the IMP-043 contract); the one
card intersecting the viewport measured `opacity: 0` mid-entrance
(it animates on intersection) and settles above 0.99, as does every
card after a programmatic scroll. A `fullPage` screenshot after the
opacity wait is attached to the test report (`hub-390-after`).

The baseline screenshots named in the item do not exist in this tree
(`.improve/artifacts/baseline/` is absent), so the earlier void was
either that same pre-observer capture or the pre-IMP-043 hidden-by-
default CSS. Either way the grid paints today, and the new case —
with IMP-043's pre-observer opacity assertions in `journey.shell` —
is the permanent guard. Screenshot evidence lives in test-results via
`testInfo.attach` (repo policy; `.improve/artifacts/` is not ignored
in a fresh clone), not a committed PNG.
