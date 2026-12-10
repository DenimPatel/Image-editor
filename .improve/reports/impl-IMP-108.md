# IMP-108 — Render the export estimate from the proxy instead of a full-resolution re-encode

Outcome: DONE attempt 1.

- The estimate pass now renders and encodes a 256px-long-edge proxy
  (via a width-mode output override with `targetBytes` nulled so no
  quality search runs at proxy scale) and scales the encoded byte count
  by the pixel-area ratio — from the actual proxy canvas dimensions.
  At or below 256px the proxy is the target itself and the figure stays
  exact (`approximate: false`).
- The readout labels scaled figures `(approximate)` beside the existing
  `~`; `metTarget` is recomputed against the scaled bytes, quality and
  notes come from the proxy encode.
- The estimate debounce/abort machinery is unchanged; the saving is
  that a 48MP document no longer re-renders and re-encodes at full
  resolution on every settings keystroke (350ms debounce vs a
  multi-second encode).

Verification:
- Unit (ExportSheet.test): the estimate renders at {256, 192} for the
  4000×3000 fixture and the readout carries `(approximate)`; mutation
  (proxy cap raised out of reach) fails exactly that test.
- E2e: full `journey.export.spec.ts` chromium green (readout estimate
  assertions unchanged — `~` still present).
- Typecheck + lint clean.
