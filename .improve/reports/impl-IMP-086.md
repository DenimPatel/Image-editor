# IMP-086 — Blend-chip overflow fade via ResizeObserver

Outcome: DONE attempt 1.

## Approach

`GlyphRow` hand-rolled the fade with a `window.resize` listener justified
by a jsdom comment. The shared `useScrollEdges` hook (used by `ChipRow`
and `ToolTabBar`) already does this correctly: ResizeObserver primary,
window-resize only as a no-observer fallback, disconnect on unmount,
identical-tolerance measurement. `GlyphRow` now uses the hook;
`data-more` is `overflowing && !afterEnd` (the CSS mask is trailing-edge
only, so fading at the end would lie over the last chip — same rule as
`ChipRowShell`). The jsdom comment is deleted; the replacement comment
names the actual reason the observer is safe (detent/breakpoint/scrollbar
changes resize the row without resizing the window).
`grep jsdom` on `LayerPanels.tsx` and `ChipRow.tsx`: no matches.
(Unused `useEffect` import removed.)

Note: the spec says "nine chips"; the factory has eight
(`blendModes()` length 8, asserted by an existing test). Comments updated
to eight where touched.

## Tests

- Unit wiring (`src/features/layers/panels.test.tsx`): stub ResizeObserver
  captures callbacks; geometry change + observer fire flips `data-more`
  false→true; a bare window `resize` event afterwards does NOT clear it;
  next observer fire clears it.
- Hook (`src/hooks/useScrollEdges.test.tsx`): spying stub observer asserts
  `observe(row)` on mount and exactly one `disconnect()` on unmount.
- E2E (`e2e/journey.layer-panels.spec.ts`, new case + fixtures import fix):
  real Chromium, viewport untouched; `flexWrap=nowrap` changes only the
  row's geometry, `data-more` polls to `true` against live
  scrollWidth/clientWidth, and back to `false` when wrapping restored.

## Verification

- Unit: `useScrollEdges` + `panels` + `LayerPanels` suites 69 passed.
- E2E chromium: whole spec 8/8 passed (11.3 s). Local cache initially had
  the wrong browser build (1254 vs required 1243); installed matching
  Chromium headless shell via `playwright install chromium`.
- Mutations: reverting `GlyphRow` to the window-resize implementation
  fails both the unit wiring test and the new e2e case; current
  implementation passes both.
- Typecheck + lint clean.
