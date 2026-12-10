# IMP-058 — Give the layer-row glyph controls real accessible names

Outcome: DONE attempt 1.

- Every glyph-only control on a layer row now carries its layer's own
  name: `Hide/Show <rowName> layer`, `Rename <rowName> layer`,
  `Duplicate …`, `Bring … to front`, `Send … to back`,
  `Delete <rowName> layer`, `Move <rowName> layer up/down` — built from
  the same `layerRowName` the row displays, so the name a screen reader
  announces is the name the sighted user sees. Glyph characters remain
  text children only where they already were; `aria-label` wins, and
  the SVG glyphs were already `aria-hidden` via the icon helper.
- Crop rotate/flip/fill glyphs already carried names
  (`Rotate left`, `Flip horizontally`, …) — verified, unchanged. Blend
  chips are text-labelled already. A scan for buttons with neither
  accessible name nor text across `src/components/**` returns none
  (criterion 3's sweep, by script).
- Downstream locators updated to the per-layer names: `panels.test`
  (label assertions + click targets), `layerVisuals.test` (watermark
  `© Your Company Name` row name), and e2e journeys (layers,
  layer-verify, desktop-truthfulness, layer-panels row-name locators
  made `exact` where the row name is now a substring of every control).

Verification:
- Unit: panels + layerVisuals + LayerPanels suites green, incl. a new
  case asserting the full `… Flood layer` strings and unselected-row
  move/hide names.
- E2e (`journey.layers.spec.ts`): `Delete Text · Flood layer` present
  by name and focusable after renaming a layer to Flood.
- Typecheck + lint clean.
