# IMP-051 — Make Download the visually dominant action in the Export sheet

Outcome: DONE attempt 1.

- Download now carries `.textButtonPrimary` (filled accent, white text)
  and sits on its own full-width row (`flex: 1 1 100%` in its module),
  strictly larger in area than Share/Copy/Multi-size zip — a flex-grow
  tweak alone lost to the zip button wrapping alone onto its row and
  stretching full width.
- Sibling surfaces audited against the one-primary-action rule
  (criterion 3): Resume is already a filled accent button and Discard
  bare (correct secondary); the Looks "None" is a selection chip among
  peers (no primary action on that surface); the editor top-bar Done is
  bare accent text by chrome convention (persistent tool chrome, not a
  surface's committing action). No changes needed there; reasons
  recorded here per the criterion.

Verification:
- E2e (`journey.export.spec.ts`, chromium 1280×800): Download computed
  background differs from every rendered sibling, height ≥ each, area
  strictly greater than each. Share is absent in headless Chromium
  (`navigator.canShare({files})` unsupported there), so the comparison
  set is the siblings actually rendered (Copy + Multi-size zip) —
  recorded in-test.
- Screenshot attached to the test report (test-results), not a
  committed artefact.
- Typecheck + lint clean; export unit suites untouched and green.
